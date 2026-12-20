import React, { useState, useRef, useEffect } from 'react';
import { Bot, Send, X, Sparkles, Loader2, BookOpen } from 'lucide-react';
import api from '../../services/api';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  sources?: string[];
}

const QUICK_QUESTIONS = [
  'ما هي جهات إخلاء الطرف؟',
  'كيف أرفع مستنداً وأحدد سببه؟',
  'أنواع الشهادات ومدة الإصدار',
  'كيف أتابع طلباتي وأحمل الـ PDF؟',
  'شروط عمل توكيل استلام',
  'كيف أقدم مذكرة تصحيح بيانات؟',
  'ما هي بوابة التوظيف لأكاديمية السادات؟',
];

export const GraduatesAssistantChat: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: 'أهلاً بك في المساعد الذكي لشؤون الخريجين! اسألني عن إخلاء الطرف، الشهادات الورقية، التوكيلات الرسمية، أو مذكرات تصحيح البيانات.',
    },
  ]);

  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isOpen]);

  const sendQuestion = async (questionText: string) => {
    const trimmed = questionText.trim();
    if (!trimmed || isSending) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setIsSending(true);

    try {
      const res = await api.post('/ai/chat', { question: trimmed });
      const data = res.data?.data;
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: data?.answer || 'تعذر الحصول على إجابة حالياً.',
          sources: Array.isArray(data?.sources) ? data.sources : [],
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: 'assistant',
          text: 'حدث خطأ أثناء الاتصال بالمساعد الذكي. يرجى المحاولة مرة أخرى.',
        },
      ]);
    } finally {
      setIsSending(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendQuestion(input);
  };

  return (
    <div className="fixed bottom-5 left-5 z-50" dir="rtl">
      {/* Chat Window */}
      {isOpen && (
        <div className="mb-3 w-[340px] sm:w-[390px] h-[500px] bg-white rounded-2xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-150">
          {/* Header */}
          <div className="bg-gradient-to-r from-[#0F203C] to-[#183153] text-white px-4 py-3.5 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-white/15 border border-white/20 flex items-center justify-center">
                <Bot className="w-5 h-5 text-amber-300" />
              </div>
              <div>
                <h4 className="text-xs sm:text-sm font-black font-cairo leading-tight">
                  المساعد الذكي لشؤون الخريجين
                </h4>
                <div className="flex items-center gap-1.5 text-[10px] text-sky-200">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  <span>متصل • خدمة الذكاء الاصطناعي</span>
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="p-1.5 rounded-lg text-sky-200 hover:text-white hover:bg-white/10 transition-colors"
              title="إغلاق"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Messages */}
          <div
            ref={scrollRef}
            className="flex-1 overflow-y-auto p-3.5 space-y-3 bg-slate-50/70"
          >
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex ${m.role === 'user' ? 'justify-start' : 'justify-end'}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-line shadow-xs ${
                    m.role === 'user'
                      ? 'bg-[#0F203C] text-white rounded-br-sm'
                      : 'bg-white text-slate-800 border border-slate-200 rounded-bl-sm'
                  }`}
                >
                  <p>{m.text}</p>
                  {m.sources && m.sources.length > 0 && (
                    <div className="mt-2 pt-1.5 border-t border-slate-100 flex flex-wrap gap-1">
                      {m.sources.map((src, idx) => (
                        <span
                          key={idx}
                          className="inline-flex items-center gap-1 text-[10px] font-semibold bg-sky-50 text-sadat-blue px-2 py-0.5 rounded-md border border-sky-200/70"
                        >
                          <BookOpen className="w-2.5 h-2.5" />
                          <span>{src}</span>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}

            {isSending && (
              <div className="flex justify-end">
                <div className="bg-white border border-slate-200 rounded-2xl rounded-bl-sm px-3.5 py-2 text-xs text-slate-500 flex items-center gap-2">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-sadat-navy" />
                  <span>جاري البحث في لائحة شؤون الخريجين...</span>
                </div>
              </div>
            )}
          </div>

          {/* Quick Question Chips */}
          <div className="px-3 py-2 bg-white border-t border-slate-100 flex gap-1.5 overflow-x-auto shrink-0">
            {QUICK_QUESTIONS.map((q) => (
              <button
                key={q}
                type="button"
                disabled={isSending}
                onClick={() => sendQuestion(q)}
                className="shrink-0 text-[10px] font-bold px-2.5 py-1 rounded-full bg-slate-100 hover:bg-sky-50 text-sadat-navy border border-slate-200 hover:border-sky-300 transition-colors"
              >
                {q}
              </button>
            ))}
          </div>

          {/* Input Form */}
          <form
            onSubmit={handleSubmit}
            className="p-2.5 bg-white border-t border-slate-200 flex items-center gap-2 shrink-0"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="اكتب استفسارك هنا..."
              className="flex-1 text-xs px-3 py-2 rounded-xl bg-slate-100 border border-transparent focus:bg-white focus:border-sadat-navy outline-none text-slate-800"
            />
            <button
              type="submit"
              disabled={!input.trim() || isSending}
              className="p-2 rounded-xl bg-[#0F203C] hover:bg-[#183153] text-white transition-colors disabled:opacity-40"
              title="إرسال"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}

      {/* Floating Toggle Button */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="group flex items-center gap-2.5 px-4 py-3 rounded-full bg-gradient-to-r from-[#0F203C] to-[#183153] text-white shadow-xl hover:shadow-2xl hover:scale-[1.03] transition-all border border-white/15"
      >
        <div className="relative">
          <Bot className="w-5 h-5 text-amber-300" />
          <Sparkles className="w-2.5 h-2.5 text-cyan-300 absolute -top-1 -right-1" />
        </div>
        <span className="text-xs font-bold hidden sm:inline">
          {isOpen ? 'إغلاق المساعد' : 'اسأل المساعد الذكي'}
        </span>
      </button>
    </div>
  );
};
