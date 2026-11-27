import json
import os
import re
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path

RULES_FILE = Path(__file__).with_name("dummy_graduate_affairs_rules.txt")


def load_sections() -> list[dict]:
    if not RULES_FILE.exists():
        return []
    raw = RULES_FILE.read_text(encoding="utf-8")
    sections = []
    current_title = "لائحة شؤون الخريجين"
    current_lines: list[str] = []

    for line in raw.splitlines():
        stripped = line.strip()
        if stripped.startswith("[") and stripped.endswith("]"):
            if current_lines:
                sections.append({
                    "source": current_title,
                    "content": "\n".join(current_lines).strip(),
                })
                current_lines = []
            current_title = stripped[1:-1].strip()
        elif stripped:
            current_lines.append(stripped)

    if current_lines:
        sections.append({
            "source": current_title,
            "content": "\n".join(current_lines).strip(),
        })
    return sections


SECTIONS = load_sections()

KEYWORD_SYNONYMS = {
    "إخلاء": ["اخلاء", "طرف", "جهات", "مكتبة", "عسكرية", "حسابات", "خزينة", "clearance", "موافقة"],
    "مستند": ["مستندات", "رفع", "ايصال", "إيصال", "صيغة", "حجم", "سبب", "حذف", "upload"],
    "شهادة": ["شهادات", "إفادة", "افادة", "تقديرات", "ورقية", "تخرج", "certificate", "استخراج", "مدة"],
    "متابعة": ["طلباتي", "صادرة", "تحميل", "pdf", "حالة", "جاهز"],
    "توكيل": ["استلام", "مندوب", "شهر عقاري", "قريب", "قرابة", "delegation"],
    "تصحيح": ["تعديل", "مذكرة", "مذكرات", "اسم", "بيانات", "خطأ", "correction", "جواز"],
    "ملف": ["أكاديمي", "اكاديمي", "شخصي", "gpa", "معدل", "تقدير", "تخصص", "profile"],
    "تحقق": ["qr", "فوري", "fawry", "شركة", "شركات", "سيريال", "verify", "دفع", "سداد"],
    "مهنية": ["وظائف", "عمل", "career", "مهارات", "توظيف", "oauth", "بوابة"],
}


def retrieve_dummy_answer(question: str, student_context: dict | None = None) -> dict:
    q_lower = question.lower().strip()
    tokens = [t for t in re.split(r"[\s،؟?!.,]+", q_lower) if len(t) >= 2]

    scored: list[tuple[int, dict]] = []
    for sec in SECTIONS:
        haystack = f"{sec['source']} {sec['content']}".lower()
        score = 0
        for tok in tokens:
            if tok in sec["source"].lower():
                score += 5
            elif tok in haystack:
                score += 2
        for key, syns in KEYWORD_SYNONYMS.items():
            if any(w in q_lower for w in [key, *syns]) and any(w in haystack for w in [key, *syns]):
                score += 4
        if score > 0:
            scored.append((score, sec))

    scored.sort(key=lambda x: x[0], reverse=True)
    if not scored:
        top_docs = []
    elif len(scored) > 1 and scored[1][0] >= scored[0][0] * 0.85:
        top_docs = [scored[0][1], scored[1][1]]
    else:
        top_docs = [scored[0][1]]

    if not top_docs:
        return {
            "question": question,
            "answer": (
                "مرحباً بك في المساعد الذكي لشؤون الخريجين بأكاديمية السادات. "
                "يمكنني مساعدتك في الاستفسار عن: إخلاء الطرف (4 جهات)، استخراج الشهادات الورقية والإفادات، "
                "التوكيلات الرسمية، مذكرات تصحيح البيانات، التحقق الرقمي عبر QR، أو البوابة المهنية الذكية."
            ),
            "sources": [],
            "found": False,
            "mode": "python-dummy-rag",
        }

    name = (student_context or {}).get("name") or ""
    greeting = f"أهلاً بك يا {name}،\n\n" if name else ""
    combined = "\n\n".join(f"• {d['source']}:\n{d['content']}" for d in top_docs)
    return {
        "question": question,
        "answer": f"{greeting}{combined}",
        "sources": [d["source"] for d in top_docs],
        "found": True,
        "mode": "python-dummy-rag",
    }


class Handler(BaseHTTPRequestHandler):
    def _send_json(self, status: int, payload: dict):
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if self.path == "/health":
            self._send_json(200, {"status": "ok", "sections": len(SECTIONS)})
        else:
            self._send_json(404, {"error": "Not found"})

    def do_POST(self):
        if self.path == "/chat":
            length = int(self.headers.get("Content-Length", 0))
            raw = self.rfile.read(length) if length > 0 else b"{}"
            data = json.loads(raw.decode("utf-8"))
            result = retrieve_dummy_answer(
                question=data.get("question", ""),
                student_context=data.get("studentContext"),
            )
            self._send_json(200, result)
        else:
            self._send_json(404, {"error": "Not found"})


if __name__ == "__main__":
    port = int(os.getenv("AI_SERVICE_PORT", "8001"))
    server = HTTPServer(("127.0.0.1", port), Handler)
    print(f"[AI Service] Running on http://127.0.0.1:{port} ({len(SECTIONS)} knowledge sections)")
    server.serve_forever()
