"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  PenTool, 
  Sparkles, 
  Eye, 
  Copy, 
  Check, 
  Calendar,
  Send,
  Zap
} from "lucide-react";
import { Youtube } from "@/components/BrandIcons";
import { apiRequest } from "@/lib/api";

export default function ContentStudioPage() {
  const [editorText, setEditorText] = useState("");
  const [topic, setTopic] = useState("");
  const [platform, setPlatform] = useState("linkedin");
  const [tone, setTone] = useState("professional");
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [aiSuggestions, setAiSuggestions] = useState<string[]>([]);
  const [aiHashtags, setAiHashtags] = useState<string[]>([]);

  const handleGenerate = async () => {
    if (!topic) return;
    setLoading(true);
    try {
      const res = await apiRequest<{
        generated_text: string;
        key_ideas?: string[];
        hashtags?: string[];
      }>("/ai/generate", {
        method: "POST",
        body: JSON.stringify({
          platform,
          topic,
          tone,
          keywords: []
        })
      });
      setEditorText(res.generated_text);
      setAiSuggestions(res.key_ideas || []);
      setAiHashtags(res.hashtags || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(editorText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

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
        <h1 className="text-3xl font-extrabold text-white tracking-tight">استوديو صناعة المحتوى</h1>
        <p className="text-sm text-zinc-400 mt-1">اكتب منشوراتك، دع الذكاء الاصطناعي يصيغها لك، وعاين شكلها النهائي قبل النشر.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left column: AI Generator controller */}
        <div className="rounded-2xl border border-border glass-panel p-5 space-y-5 h-fit">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-primary pulse-glowing-indicator" />
            <h3 className="font-bold text-white text-base">منشئ الأفكار بالـ AI</h3>
          </div>

          <div className="space-y-4">
            {/* Topic Input */}
            <div className="space-y-1.5 text-right">
              <label className="text-xs text-zinc-400 font-bold">فكرة أو موضوع المنشور:</label>
              <input
                type="text"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="مثال: أهمية الـ Design Systems..."
                className="w-full bg-zinc-950/80 border border-border rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-zinc-650 focus:outline-none focus:border-primary/50 transition-colors"
              />
            </div>

            {/* Platform Select */}
            <div className="space-y-1.5 text-right">
              <label className="text-xs text-zinc-400 font-bold font-sans">المنصة المستهدفة:</label>
              <select
                value={platform}
                onChange={(e) => setPlatform(e.target.value)}
                className="w-full bg-zinc-950/80 border border-border rounded-xl px-3.5 py-2.5 text-sm text-zinc-300 focus:outline-none focus:border-primary/50 transition-colors"
              >
                <option value="linkedin">LinkedIn</option>
                <option value="youtube">YouTube</option>
                <option value="instagram">Instagram</option>
              </select>
            </div>

            {/* Tone Selector */}
            <div className="space-y-1.5 text-right">
              <label className="text-xs text-zinc-400 font-bold">نبرة وصوت المحتوى:</label>
              <select
                value={tone}
                onChange={(e) => setTone(e.target.value)}
                className="w-full bg-zinc-950/80 border border-border rounded-xl px-3.5 py-2.5 text-sm text-zinc-300 focus:outline-none focus:border-primary/50 transition-colors"
              >
                <option value="professional">مهني واحترافي</option>
                <option value="inspirational">ملهم ومحفز</option>
                <option value="technical">تقني عميق</option>
                <option value="witty">ذكي ومرح</option>
              </select>
            </div>

            {/* Generate Trigger */}
            <button
              onClick={handleGenerate}
              disabled={loading || !topic}
              className={`w-full py-3 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all ${
                loading || !topic 
                  ? "bg-zinc-800 text-zinc-550 border border-zinc-700 cursor-not-allowed" 
                  : "bg-primary hover:bg-violet-650 text-white shadow-lg shadow-primary/20"
              }`}
            >
              {loading ? (
                <>
                  <span className="animate-spin rounded-full h-3.5 w-3.5 border border-white border-t-transparent"></span>
                  جاري صياغة المنشور بالـ AI...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  توليد المحتوى الذكي
                </>
              )}
            </button>
          </div>

          {/* AI tags & suggestion summaries once generated */}
          {aiSuggestions.length > 0 && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="pt-4 border-t border-border space-y-3"
            >
              <div className="text-right">
                <span className="text-[10px] text-zinc-500 font-bold block">مواضيع مستقبلية مقترحة:</span>
                <ul className="space-y-1.5 mt-2">
                  {aiSuggestions.map((s, idx) => (
                    <li key={idx} className="text-xs text-zinc-300 flex items-start gap-1.5 bg-zinc-950/40 p-1.5 rounded-lg border border-border/20">
                      <span className="text-primary font-bold">•</span>
                      <span>{s}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="text-right">
                <span className="text-[10px] text-zinc-500 font-bold block">هاشتاجات الـ SEO المكتشفة:</span>
                <div className="flex flex-wrap gap-1 mt-2">
                  {aiHashtags.map((tag, idx) => (
                    <span key={idx} className="text-[10px] bg-primary/10 text-primary border border-primary/20 px-2 py-0.5 rounded">
                      #{tag}
                    </span>
                  ))}
                </div>
              </div>
            </motion.div>
          )}
        </div>

        {/* Middle column: Notion-style editor */}
        <div className="rounded-2xl border border-border glass-panel p-5 lg:col-span-2 flex flex-col justify-between min-h-[500px]">
          <div className="flex items-center justify-between border-b border-border/60 pb-3 mb-4">
            <div className="flex items-center gap-2">
              <PenTool className="w-4 h-4 text-primary" />
              <span className="font-bold text-sm text-white">المحرر البسيط (Notion Style)</span>
            </div>
            
            {/* Copy / Actions buttons */}
            <div className="flex gap-2">
              <button 
                onClick={handleCopy}
                disabled={!editorText}
                className="p-1.5 rounded-lg hover:bg-zinc-800 text-zinc-400 hover:text-white border border-transparent hover:border-border transition-all disabled:opacity-40"
              >
                {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Textarea Workspace */}
          <div className="flex-1 relative">
            <AnimatePresence>
              {loading && (
                <motion.div 
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 0.8 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 bg-background/80 blur-xs rounded-xl z-10 flex flex-col items-center justify-center space-y-3"
                >
                  <div className="space-y-2 w-3/4">
                    <div className="h-4 bg-zinc-800 rounded-lg animate-pulse w-full"></div>
                    <div className="h-4 bg-zinc-800 rounded-lg animate-pulse w-5/6"></div>
                    <div className="h-4 bg-zinc-800 rounded-lg animate-pulse w-4/5"></div>
                    <div className="h-4 bg-zinc-800 rounded-lg animate-pulse w-3/4"></div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <textarea
              value={editorText}
              onChange={(e) => setEditorText(e.target.value)}
              placeholder="ابتدئ كتابة أفكارك هنا أو دع المساعد الذكي ينسجها لك بالكامل..."
              className="w-full h-full min-h-[300px] bg-transparent resize-none focus:outline-none text-zinc-200 text-sm leading-relaxed text-right font-sans"
            />
          </div>

          {/* Social scheduler action bar */}
          <div className="pt-4 border-t border-border flex flex-col sm:flex-row items-center justify-between gap-4 mt-4">
            <span className="text-[10px] text-zinc-500">ملاحظة: يمكنك نسخ النص أو جدولته للبث المباشر.</span>
            
            <div className="flex gap-2 w-full sm:w-auto">
              <button className="flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-zinc-900 border border-border hover:border-zinc-800 text-zinc-300 hover:text-white text-xs font-bold transition-all">
                <Calendar className="w-3.5 h-3.5" /> جدولة
              </button>
              <button className="flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-primary hover:bg-violet-650 text-white text-xs font-bold transition-all shadow-lg shadow-primary/10">
                <Send className="w-3.5 h-3.5" /> نشر فوري
              </button>
            </div>
          </div>
        </div>

      </div>

      {/* Visual Live Platform Mockup Preview Canvas */}
      <div className="rounded-2xl border border-border glass-panel p-6 space-y-4">
        <div className="flex items-center gap-2 border-b border-border/60 pb-3">
          <Eye className="w-4 h-4 text-emerald-400" />
          <h3 className="font-bold text-white text-base">معاينة المنشور المباشرة (Live Mockup Preview)</h3>
          <span className="text-[10px] text-zinc-500 border border-zinc-700 rounded-full px-2 py-0.5">
            معاينة تصميم فقط — بلا أرقام حقيقية
          </span>
        </div>

        <div className="flex items-center justify-center bg-zinc-950/60 p-4 md:p-8 rounded-xl border border-border/40">
          
          {/* Dynamic Mockup Shell based on selected platform */}
          {platform === "linkedin" && (
            <div className="bg-[#1d2226] border border-[#2d3236] text-[#e0e0e0] font-sans w-full max-w-lg rounded-xl p-4 text-right shadow-2xl" dir="rtl">
              {/* Header profile info */}
              <div className="flex items-center gap-2.5 mb-3">
                <div className="w-10 h-10 rounded-full overflow-hidden bg-primary/20 border border-primary/30 flex items-center justify-center text-white text-sm font-bold font-mono">
                  AI
                </div>
                <div>
                  <h4 className="font-bold text-sm text-[#f3f5f7] flex items-center gap-1">
                    — <span className="text-[10px] text-zinc-500 font-normal">معاينة</span>
                  </h4>
                  <p className="text-[10px] text-zinc-400 leading-tight">SaaS Founder | AI Enthusiast</p>
                  <p className="text-[9px] text-zinc-500 mt-0.5">منذ ساعة • 🌐</p>
                </div>
              </div>

              {/* Content block */}
              <div className="space-y-3 text-xs leading-relaxed text-[#f3f5f7] whitespace-pre-line select-none">
                {editorText || "سيظهر نص منشور LinkedIn الرائع هنا بمجرد كتابته أو توليده بالذكاء الاصطناعي..."}
              </div>

              {/* Divider and Linkedin buttons */}
              <div className="border-t border-[#2d3236] mt-4 pt-2 flex items-center justify-around text-xs text-zinc-400">
                <span className="flex items-center gap-1 cursor-pointer hover:bg-zinc-800 py-1.5 px-3 rounded-lg">👍 أعجبني</span>
                <span className="flex items-center gap-1 cursor-pointer hover:bg-zinc-800 py-1.5 px-3 rounded-lg">💬 تعليق</span>
                <span className="flex items-center gap-1 cursor-pointer hover:bg-zinc-800 py-1.5 px-3 rounded-lg">🔁 مشاركة</span>
              </div>
            </div>
          )}

          {platform === "youtube" && (
            <div className="bg-[#0f0f0f] border border-[#272727] text-white font-sans w-full max-w-lg rounded-xl overflow-hidden shadow-2xl">
              {/* YouTube video preview simulation */}
              <div className="aspect-video bg-zinc-900 border-b border-border/40 relative flex items-center justify-center">
                <div className="p-3 bg-red-650 rounded-full text-white cursor-pointer hover:scale-105 transition-transform flex items-center justify-center">
                  <Youtube className="w-8 h-8 fill-white text-transparent" />
                </div>
              </div>

              {/* Title & info */}
              <div className="p-4 text-right" dir="rtl">
                <h4 className="font-bold text-sm text-white line-clamp-2">
                  {topic ? `الذكاء الاصطناعي والمستقبل: شرح لـ ${topic}` : "عنوان فيديو اليوتيوب الرائع سيظهر هنا..."}
                </h4>
                <div className="flex items-center justify-between text-[10px] text-zinc-500 mt-2">
                  <span>—</span>
                  <span className="bg-zinc-800 text-zinc-300 px-2.5 py-1 rounded-full font-bold">اشتراك</span>
                </div>

                {/* Description Mock card */}
                <div className="bg-zinc-900 border border-border/60 rounded-xl p-3.5 mt-3 text-xs leading-relaxed text-zinc-300 whitespace-pre-line select-none">
                  <span className="font-bold text-white block mb-1">وصف الفيديو:</span>
                  {editorText || "سيظهر وصف يوتيوب المفصل وجدول الأوقات هنا..."}
                </div>
              </div>
            </div>
          )}

          {platform === "instagram" && (
            <div className="bg-black border border-[#272727] text-white font-sans w-full max-w-sm rounded-xl overflow-hidden shadow-2xl text-right" dir="rtl">
              {/* Instagram Feed Header */}
              <div className="flex items-center justify-between p-3">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full overflow-hidden bg-primary/20 border border-primary/30 flex items-center justify-center text-white text-xs font-bold font-mono">
                    AI
                  </div>
                  <span className="font-bold text-xs">—</span>
                </div>
                <span className="text-zinc-500 font-bold">•••</span>
              </div>

              {/* Video/Image canvas mock */}
              <div className="aspect-square bg-gradient-to-tr from-violet-650 to-indigo-700 relative flex items-center justify-center p-6">
                <div className="text-center space-y-2 max-w-xs">
                  <Zap className="w-12 h-12 text-white mx-auto pulse-glowing-indicator" />
                  <p className="font-extrabold text-sm text-white tracking-wide">{topic.toUpperCase() || "SaaS Minimal Visual"}</p>
                  <p className="text-[10px] text-zinc-300">طفرة الأداء والتصميم البسيط ✨</p>
                </div>
              </div>

              {/* Feed interaction icons */}
              <div className="p-3 space-y-2">
                <div className="flex items-center gap-3 text-white">
                  <span className="hover:scale-110 transition-transform cursor-pointer">❤️</span>
                  <span className="hover:scale-110 transition-transform cursor-pointer">💬</span>
                  <span className="hover:scale-110 transition-transform cursor-pointer">✈️</span>
                </div>
                
                {/* Description snippet */}
                <div className="text-xs leading-relaxed text-zinc-200">
                  <span className="font-bold ml-1.5">—</span>
                  <span className="text-zinc-300 select-none whitespace-pre-line">{editorText || "سيظهر هنا شرح كابشن انستجرام الرائع..."}</span>
                </div>
              </div>
            </div>
          )}

        </div>
      </div>
    </motion.div>
  );
}
