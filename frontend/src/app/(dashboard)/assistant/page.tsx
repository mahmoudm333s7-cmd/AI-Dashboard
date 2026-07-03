"use client";

import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  MessageSquare, 
  Send, 
  Mic, 
  MicOff, 
  Sparkles, 
  Brain, 
  Volume2, 
  RefreshCw,
  Zap,
  TrendingUp,
  Share2
} from "lucide-react";
import { apiRequest, AIMemory } from "@/lib/api";

interface Message {
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
}

export default function AIAssistantPage() {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "assistant",
      content: "مرحباً بك! أنا مساعدك الذكي الخاص بالمنصة. لقد قمت بمراجعة إحصائيات حساباتك وجاهز لمساعدتك في صياغة منشوراتك، توليد الأفكار، أو تحليل نسب تفاعل منشوراتك الحالية. كيف يمكنني إفادتك اليوم؟",
      timestamp: new Date()
    }
  ]);
  const [inputQuery, setInputQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [memories, setMemories] = useState<AIMemory[]>([]);
  const chatEndRef = useRef<HTMLDivElement>(null);

  const fetchMemories = async () => {
    try {
      const data = await apiRequest("/ai/memory");
      setMemories(data);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchMemories();
  }, []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const handleSend = async (queryText: string) => {
    const query = queryText.trim();
    if (!query) return;

    // Add user message
    setMessages(prev => [...prev, { role: "user", content: query, timestamp: new Date() }]);
    setInputQuery("");
    setLoading(true);

    try {
      const chatHistory = messages.map(m => ({ role: m.role, content: m.content }));
      const res = await apiRequest("/ai/chat", {
        method: "POST",
        body: JSON.stringify({
          query,
          history: chatHistory
        })
      });

      // Add assistant response
      setMessages(prev => [...prev, { role: "assistant", content: res.reply, timestamp: new Date() }]);
    } catch (e) {
      console.error(e);
      setMessages(prev => [...prev, { role: "assistant", content: "عذراً، حدث خطأ أثناء معالجة استفسارك. يرجى التحقق من اتصال الشبكة.", timestamp: new Date() }]);
    } finally {
      setLoading(false);
    }
  };

  const startVoiceRecording = () => {
    setIsRecording(true);
    // Simulate speech-to-text trigger after 4 seconds
    setTimeout(() => {
      setIsRecording(false);
      handleSend("حلل آخر منشوراتي على لينكد إن واقترح فكرة منشور جديدة");
    }, 4000);
  };

  const stopVoiceRecording = () => {
    setIsRecording(false);
  };

  const quickPrompts = [
    { title: "📊 حلل أداء حساباتي", query: "حلل إحصائيات حساباتي واقترح نوع المحتوى الأفضل" },
    { title: "✍️ منشور LinkedIn غداً", query: "اكتب مسودة منشور LinkedIn احترافي وجذاب عن نظافة الكود والسرعة" },
    { title: "💡 أفكار محتوى جديدة", query: "اقترح 3 مواضيع منشورات تقنية مبتكرة لجمهوري المستهدف" }
  ];

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="space-y-6"
      dir="rtl"
    >
      {/* Title */}
      <div>
        <h1 className="text-3xl font-extrabold text-white tracking-tight">المساعد الذكي (AI Copilot)</h1>
        <p className="text-sm text-zinc-400 mt-1">تحدث صوتياً أو كتابياً مع مساعدك المدعوم بنموذج الاستدلال المتكامل لتحليل تفاعلاتك فوراً.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        
        {/* Left Column: AI Memory panel */}
        <div className="rounded-2xl border border-border glass-panel p-5 space-y-6 h-fit lg:col-span-1">
          <div className="flex items-center gap-2 border-b border-border/60 pb-3">
            <Brain className="w-5 h-5 text-primary" />
            <h3 className="font-bold text-white text-base">ذاكرة المساعد (AI Memory)</h3>
          </div>

          <div className="space-y-4">
            <p className="text-[10px] text-zinc-500 leading-relaxed">
              يتذكر المساعد هويتك الفنية وأسلوب صياغة منشوراتك ليتوافق معها في كل إجابة:
            </p>

            <div className="space-y-3">
              {memories.map((mem) => (
                <div key={mem.id} className="p-3 bg-zinc-950/60 border border-border/60 rounded-xl space-y-1 text-right">
                  <span className="text-[9px] text-primary font-bold capitalize">{mem.key === "tone" ? "نبرة الصوت المعتمدة" : "الجمهور المستهدف"}</span>
                  <p className="text-xs text-zinc-200 leading-normal font-medium">{mem.value}</p>
                </div>
              ))}
            </div>

            <div className="p-3.5 bg-primary/5 border border-primary/10 rounded-xl flex items-center gap-2">
              <Zap className="w-4 h-4 text-primary pulse-glowing-indicator" />
              <span className="text-[10px] text-zinc-300 font-semibold">تحديث مستمر للتفضيلات</span>
            </div>
          </div>
        </div>

        {/* Right Column: Chat Workspace */}
        <div className="rounded-2xl border border-border glass-panel p-5 lg:col-span-3 flex flex-col justify-between h-[600px]">
          
          {/* Chat Headers */}
          <div className="flex items-center justify-between border-b border-border/60 pb-3">
            <div className="flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-primary" />
              <span className="font-bold text-sm text-white">الدردشة التفاعلية</span>
            </div>
            
            <div className="flex items-center gap-1.5 text-[10px] text-zinc-500">
              <span className="pulse-glowing-indicator w-2 h-2 rounded-full bg-emerald-500 block"></span> المساعد جاهز
            </div>
          </div>

          {/* Chat Messages Log */}
          <div className="flex-1 overflow-y-auto py-4 px-2 space-y-4 max-h-[420px] scrollbar-thin">
            {messages.map((m, idx) => (
              <div 
                key={idx}
                className={`flex gap-3 max-w-2xl ${m.role === "user" ? "mr-auto flex-row-reverse" : "ml-auto"}`}
              >
                {/* Avatar Icon */}
                <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 text-xs font-bold font-mono border ${
                  m.role === "user" 
                    ? "bg-zinc-900 border-zinc-750 text-white" 
                    : "bg-primary/20 border-primary/30 text-primary"
                }`}>
                  {m.role === "user" ? "ME" : "AI"}
                </div>

                {/* Message Bubble text */}
                <div className={`p-3.5 rounded-2xl text-xs leading-relaxed text-right border ${
                  m.role === "user"
                    ? "bg-primary text-white border-primary/20 rounded-tr-none"
                    : "bg-zinc-950/60 text-zinc-200 border-border rounded-tl-none"
                }`}>
                  <p className="whitespace-pre-line">{m.content}</p>
                </div>
              </div>
            ))}

            {/* Skeleton Loading state */}
            {loading && (
              <div className="flex gap-3 max-w-xl ml-auto">
                <div className="w-8 h-8 rounded-full bg-primary/20 border border-primary/30 flex items-center justify-center text-primary text-xs font-bold font-mono">
                  AI
                </div>
                <div className="p-3.5 rounded-2xl bg-zinc-950/60 text-zinc-500 border border-border rounded-tl-none text-xs flex items-center gap-1">
                  <span className="animate-bounce">●</span>
                  <span className="animate-bounce" style={{ animationDelay: "0.2s" }}>●</span>
                  <span className="animate-bounce" style={{ animationDelay: "0.4s" }}>●</span>
                </div>
              </div>
            )}
            
            <div ref={chatEndRef} />
          </div>

          {/* Quick Helper Prompts row */}
          {messages.length === 1 && !loading && (
            <div className="flex flex-wrap gap-2 mb-3 justify-end">
              {quickPrompts.map((p, idx) => (
                <button
                  key={idx}
                  onClick={() => handleSend(p.query)}
                  className="px-3.5 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-850 border border-border hover:border-zinc-800 text-zinc-300 hover:text-white text-xs font-semibold transition-all"
                >
                  {p.title}
                </button>
              ))}
            </div>
          )}

          {/* Input Box Footer */}
          <div className="border-t border-border pt-4 mt-2 flex items-center gap-3">
            {/* Text Input */}
            <div className="relative flex-1">
              <input
                type="text"
                value={inputQuery}
                onChange={(e) => setInputQuery(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSend(inputQuery)}
                placeholder={isRecording ? "جاري الاستماع لصوتك..." : "اسأل المساعد الذكي أي شيء عن بياناتك..."}
                disabled={isRecording}
                className="w-full bg-zinc-950/80 border border-border focus:border-primary/50 rounded-xl py-3 pr-4 pl-12 text-xs text-white placeholder-zinc-500 focus:outline-none transition-colors"
              />
              
              {/* Send Button */}
              <button 
                onClick={() => handleSend(inputQuery)}
                disabled={loading || isRecording || !inputQuery.trim()}
                className="absolute inset-y-0 left-2.5 flex items-center justify-center p-2 rounded-lg bg-primary hover:bg-violet-650 text-white w-8 h-8 self-center transition-all disabled:opacity-30 shadow-md shadow-primary/10"
              >
                <Send className="w-3.5 h-3.5 rotate-180" />
              </button>
            </div>

            {/* Voice microphone recorder trigger */}
            {isRecording ? (
              <div className="flex items-center gap-2">
                {/* Waveform graphic */}
                <div className="soundwave-container bg-primary/10 border border-primary/20 px-3 rounded-xl">
                  {[...Array(6)].map((_, i) => (
                    <div key={i} className="soundwave-bar"></div>
                  ))}
                </div>
                <button 
                  onClick={stopVoiceRecording}
                  className="p-3 rounded-xl bg-rose-500 hover:bg-rose-650 text-white transition-all shadow-lg shadow-rose-550/20"
                >
                  <MicOff className="w-4 h-4 animate-pulse" />
                </button>
              </div>
            ) : (
              <button 
                onClick={startVoiceRecording}
                disabled={loading}
                className="p-3 rounded-xl bg-zinc-900 border border-border hover:border-zinc-800 text-zinc-400 hover:text-white transition-all"
                title="تحدث صوتياً"
              >
                <Mic className="w-4 h-4" />
              </button>
            )}
          </div>

        </div>

      </div>
    </motion.div>
  );
}
