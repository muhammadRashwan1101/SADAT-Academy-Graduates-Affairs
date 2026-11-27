import { Request, Response, NextFunction } from 'express';
import { Graduate } from '../../models/Graduate';
import { Clearance } from '../../models/Clearance';

const AI_SERVICE_URL = process.env.AI_SERVICE_URL || 'http://127.0.0.1:8001';

interface KnowledgeSection {
  source: string;
  keywords: string[];
  content: string;
}

const DUMMY_KNOWLEDGE_BASE: KnowledgeSection[] = [
  {
    source: 'متابعة إخلاء الطرف - الجهات الأربع',
    keywords: ['إخلاء', 'اخلاء', 'طرف', 'جهات', 'مكتبة', 'عسكرية', 'حسابات', 'خزينة', 'clearance', 'موافقة'],
    content:
      'تتطلب إجراءات التخرج موافقة 4 جهات من صفحة "متابعة إخلاء الطرف": (1) شؤون الطلاب، (2) الحسابات والخزينة، (3) المكتبة المركزية، (4) إدارة التربية العسكرية. لا يمكن تقديم طلب استخراج شهادة إلا بعد تحول حالة إخلاء الطرف الإجمالية إلى "مكتمل".',
  },
  {
    source: 'مركز رفع المستندات وسبب الرفع',
    keywords: ['مستند', 'مستندات', 'رفع', 'ايصال', 'إيصال', 'صيغة', 'حجم', 'سبب', 'حذف', 'upload'],
    content:
      'من صفحة "مركز رفع المستندات" يمكنك رفع المسوغات بصيغ PDF/PNG/JPG/WEBP (بحد أقصى 10MB)، مع اختيار أو كتابة "سبب رفع المستند" لتسهيل المراجعة الإدارية. يمكنك حذف المستند ما دام في حالة "بانتظار المراجعة" أو "مرفوض".',
  },
  {
    source: 'طلب استخراج شهادة تخرج أو إفادة أو بيان تقديرات',
    keywords: ['شهادة', 'شهادات', 'إفادة', 'افادة', 'تقديرات', 'ورقية', 'ورقي', 'تخرج', 'استخراج', 'مدة', 'certificate'],
    content:
      'من صفحة "طلب استخراج شهادة" (بعد اكتمال إخلاء الطرف): (1) إفادة تخرج مؤقتة صالحة 6 أشهر (تُصدر خلال 24 ساعة عمل)، (2) شهادة تخرج ورقية أصلية مذهبة (3-5 أيام عمل)، (3) بيان تقديرات رسمي عربي/إنجليزي.',
  },
  {
    source: 'متابعة الطلبات والشهادات الرسمية الصادرة',
    keywords: ['متابعة', 'طلباتي', 'صادرة', 'تحميل', 'pdf', 'حالة', 'جاهز'],
    content:
      'من صفحة "طلباتي ومتابعتها" يمكنك متابعة مراحل كل طلب (قيد المراجعة، قيد التجهيز، جاهز للاستلام، صادر)، ومن صفحة "شهاداتي الرسمية الصادرة" يمكنك تحميل ملف PDF الموثق برقم تسلسلي ورمز QR.',
  },
  {
    source: 'طلب توكيل رسمي لاستلام الشهادة',
    keywords: ['توكيل', 'توكيلات', 'استلام', 'مندوب', 'شهر عقاري', 'قريب', 'قرابة', 'delegation'],
    content:
      'من صفحة "طلب توكيل استلام" يُسمح بتوكيل أحد أقارب الدرجة الأولى فقط (أب، أم، أخ، أخت، زوج/زوجة) مع إدخال بيانات الموكل إليه والرقم القومي وإرفاق صورة التوكيل الموثق بالشهر العقاري.',
  },
  {
    source: 'مذكرات تصحيح البيانات الأكاديمية',
    keywords: ['تصحيح', 'تعديل', 'مذكرة', 'مذكرات', 'اسم', 'بيانات', 'خطأ', 'correction', 'جواز'],
    content:
      'من صفحة "طلب تصحيح بيانات أكاديمية" يمكنك تقديم مذكرة لتعديل الاسم بالعربية أو الإنجليزية (وفقاً لجواز السفر) أو الرقم القومي أو التقدير مع إرفاق المستند الثبوتي للمراجعة.',
  },
  {
    source: 'الملف الأكاديمي والشخصي',
    keywords: ['ملف', 'أكاديمي', 'اكاديمي', 'شخصي', 'gpa', 'معدل', 'تقدير', 'تخصص', 'profile'],
    content:
      'من صفحة "الملف الأكاديمي والشخصي" يمكنك مراجعة الكود الجامعي، الرقم القومي، الكلية، التخصص، سنة التخرج، المعدل التراكمي (GPA)، والتقدير العام.',
  },
  {
    source: 'التحقق الرقمي عبر QR وسداد رسوم FawryPay',
    keywords: ['تحقق', 'qr', 'فوري', 'fawry', 'شركة', 'شركات', 'سيريال', 'verify', 'دفع', 'سداد'],
    content:
      'كل شهادة صادرة تحتوي على رقم تسلسلي ورمز QR للتحقق عبر (/verify) باستخدام بوابة FawryPay (بطاقة بنكية مع 3D Secure، كود فوري، أو محفظة إلكترونية).',
  },
  {
    source: 'البوابة المهنية الذكية (Career Intelligent Portal)',
    keywords: ['مهنية', 'وظائف', 'عمل', 'career', 'مهارات', 'توظيف', 'oauth', 'بوابة'],
    content:
      'من صفحة اختيار البوابة (/portal) أو القائمة الجانبية يتم توجيهك إلى البوابة المهنية الذكية مع نقل بيانات حسابك الأكاديمي تلقائياً (OAuth SSO) لاستكشاف الوظائف وتحليل المهارات.',
  },
];

function answerFromDummyBase(question: string, studentContext: Record<string, any>) {
  const qLower = question.toLowerCase().trim();
  const tokens = qLower.split(/[\s،؟?!.,]+/).filter((t) => t.length >= 2);

  const scored = DUMMY_KNOWLEDGE_BASE.map((sec) => {
    let score = 0;
    const text = `${sec.source} ${sec.content}`.toLowerCase();
    for (const kw of sec.keywords) {
      if (qLower.includes(kw)) score += 4;
    }
    for (const tok of tokens) {
      if (text.includes(tok)) score += 2;
    }
    return { score, sec };
  })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score);

  const top =
    scored.length === 0
      ? []
      : scored.length > 1 && scored[1].score >= scored[0].score * 0.85
      ? [scored[0].sec, scored[1].sec]
      : [scored[0].sec];
  const name = studentContext.name ? `أهلاً بك يا ${studentContext.name}،\n\n` : '';

  if (top.length === 0) {
    return {
      question,
      answer: `${name}مرحباً بك في المساعد الذكي لشؤون الخريجين! يمكنني مساعدتك في:\n• إخلاء الطرف (4 جهات)\n• استخراج الشهادات الورقية والإفادات\n• التوكيلات الرسمية\n• مذكرات تصحيح البيانات\n• البوابة المهنية الذكية`,
      sources: [],
      found: false,
      mode: 'node-dummy-rag',
    };
  }

  let statusNote = '';
  if (studentContext.clearanceStatus && qLower.match(/إخلاء|اخلاء|شهادة|حالتي|موقف/)) {
    const statusAr =
      studentContext.clearanceStatus === 'completed'
        ? 'مكتمل (يمكنك طلب الشهادات الآن)'
        : 'قيد المراجعة';
    statusNote = `\n\n📌 حالة إخلاء الطرف الحالية لحسابك (${studentContext.studentId || ''}): ${statusAr}.`;
  }

  return {
    question,
    answer: `${name}${top.map((d) => `• ${d.source}:\n${d.content}`).join('\n\n')}${statusNote}`,
    sources: top.map((d) => d.source),
    found: true,
    mode: 'node-dummy-rag',
  };
}

export class AiController {
  async chat(req: Request, res: Response, next: NextFunction) {
    try {
      const question = String(req.body?.question || '').trim();
      if (!question) {
        res.status(400).json({ success: false, message: 'يرجى كتابة سؤالك أولاً' });
        return;
      }

      // Build lightweight student context from DB
      const studentContext: Record<string, any> = {};
      if (req.user?.role === 'student') {
        const grad = await Graduate.findOne({ userId: req.user.userId }).select(
          'studentId personalInformation.fullNameAr clearanceId'
        );
        if (grad) {
          studentContext.studentId = grad.studentId;
          studentContext.name = grad.personalInformation?.fullNameAr;
          if (grad.clearanceId) {
            const clearance = await Clearance.findById(grad.clearanceId).select('overallStatus');
            if (clearance) studentContext.clearanceStatus = clearance.overallStatus;
          }
        }
      }

      // 1. Try Python AI Service first
      try {
        const aiRes = await fetch(`${AI_SERVICE_URL}/chat`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ question, studentContext }),
          signal: AbortSignal.timeout(2000),
        });
        if (aiRes.ok) {
          const data = await aiRes.json();
          res.json({ success: true, data });
          return;
        }
      } catch {
        // Fall back to Node.js dummy RAG knowledge base
      }

      // 2. Fallback to built-in dummy RAG knowledge base
      const fallbackData = answerFromDummyBase(question, studentContext);
      res.json({ success: true, data: fallbackData });
    } catch (err) {
      next(err);
    }
  }
}
