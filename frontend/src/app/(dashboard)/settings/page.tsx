"use client";

import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { 
  Settings, 
  Brain, 
  Key, 
  Check, 
  Save,
  HelpCircle,
  Eye,
  EyeOff
} from "lucide-react";
import { apiRequest } from "@/lib/api";

export default function SettingsPage() {
  const [tone, setTone] = useState("professional, inspirational, technical");
  const [audience, setAudience] = useState("software developers, UI/UX designers, product managers");
  
  // API keys
  const [openaiKey, setOpenaiKey] = useState("");
  const [geminiKey, setGeminiKey] = useState("");
  const [claudeKey, setClaudeKey] = useState("");
  
  const [showKeys, setShowKeys] = useState(false);
  const [savingMemory, setSavingMemory] = useState(false);
  const [savingKeys, setSavingKeys] = useState(false);
  const [savedMemorySuccess, setSavedMemorySuccess] = useState(false);
  const [savedKeysSuccess, setSavedKeysSuccess] = useState(false);

  // Load memories and keys
  useEffect(() => {
    const loadMemoriesAndKeys = async () => {
      try {
        const mems = await apiRequest("/ai/memory");
        if (mems && Array.isArray(mems)) {
          const toneMem = mems.find((m: any) => m.key === "tone");
          const audienceMem = mems.find((m: any) => m.key === "audience");
          if (toneMem) setTone(toneMem.value);
          if (audienceMem) setAudience(audienceMem.value);
        }
      } catch (e) {
        console.error("Failed to load memories:", e);
      }
      
      try {
        setOpenaiKey(localStorage.getItem("openai_api_key") || "");
        setGeminiKey(localStorage.getItem("gemini_api_key") || "");
        setClaudeKey(localStorage.getItem("claude_api_key") || "");
      } catch (e) {
        console.error("Failed to load API keys:", e);
      }
    };
    loadMemoriesAndKeys();
  }, []);

  const handleSaveMemory = async () => {
    setSavingMemory(true);
    setSavedMemorySuccess(false);
    try {
      await apiRequest("/ai/memory", {
        method: "POST",
        body: JSON.stringify({ key: "tone", value: tone })
      });
      await apiRequest("/ai/memory", {
        method: "POST",
        body: JSON.stringify({ key: "audience", value: audience })
      });
      setSavedMemorySuccess(true);
      setTimeout(() => setSavedMemorySuccess(false), 3000);
    } catch (e) {
      console.error(e);
    } finally {
      setSavingMemory(false);
    }
  };

  const handleSaveKeys = async () => {
    setSavingKeys(true);
    setSavedKeysSuccess(false);
    try {
      localStorage.setItem("openai_api_key", openaiKey);
      localStorage.setItem("gemini_api_key", geminiKey);
      localStorage.setItem("claude_api_key", claudeKey);
      setSavedKeysSuccess(true);
      setTimeout(() => setSavedKeysSuccess(false), 3000);
    } catch (e) {
      console.error(e);
    } finally {
      setSavingKeys(false);
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="space-y-8"
      dir="rtl"
    >
      {/* Title */}
      <div>
        <h1 className="text-3xl font-extrabold text-white tracking-tight flex items-center gap-3">
          <Settings className="w-8 h-8 text-primary" />
          <span>إعدادات المساعد والمنصة</span>
        </h1>
        <p className="text-sm text-zinc-400 mt-1">تخصيص مساعد الذكاء الاصطناعي وإدارة مفاتيح ربط الخدمات الخارجية.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Memory/Persona Settings */}
        <div className="rounded-2xl border border-border glass-panel p-6 flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <div className="flex items-center gap-3 border-b border-border/50 pb-3">
              <Brain className="w-6 h-6 text-primary" />
              <h3 className="font-bold text-white text-lg">ذاكرة المساعد الذكي (AI Memory)</h3>
            </div>
            
            <p className="text-xs text-zinc-400">
              تساعد هذه الإعدادات المساعد الذكي على فهم هويتك التقنية، ونبرة الصوت التي تفضل الكتابة بها، والجمهور المستهدف لمنشوراتك.
            </p>

            {/* Tone of Voice */}
            <div className="space-y-2 text-right">
              <label className="text-xs font-bold text-zinc-300 block">نبرة الصوت المعتادة (Tone of Voice)</label>
              <textarea
                value={tone}
                onChange={(e) => setTone(e.target.value)}
                placeholder="مثال: احترافية، ملهمة، تقنية واضحة مع إدراج مصطلحات بالإنجليزية..."
                rows={3}
                className="w-full bg-zinc-950/50 border border-border rounded-xl px-4 py-3 text-sm text-zinc-200 placeholder-zinc-600 focus:outline-none focus:border-primary/50 transition-colors resize-none"
              />
            </div>

            {/* Target Audience */}
            <div className="space-y-2 text-right">
              <label className="text-xs font-bold text-zinc-300 block">تفاصيل الجمهور المستهدف (Target Audience)</label>
              <textarea
                value={audience}
                onChange={(e) => setAudience(e.target.value)}
                placeholder="مثال: مطورو برمجيات، رواد أعمال مبتدئون، مصممو واجهات تجربة مستخدم..."
                rows={3}
                className="w-full bg-zinc-950/50 border border-border rounded-xl px-4 py-3 text-sm text-zinc-200 placeholder-zinc-600 focus:outline-none focus:border-primary/50 transition-colors resize-none"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-border/50 flex justify-between items-center">
            <span className="text-xs text-zinc-500">سيتم حفظ هذه البيانات في قاعدة البيانات لتطبيقها على التوليد.</span>
            <button
              onClick={handleSaveMemory}
              disabled={savingMemory}
              className="flex items-center gap-2 px-5 py-2.5 bg-primary hover:bg-primary/95 text-white rounded-xl text-xs font-bold transition-all disabled:opacity-50"
            >
              {savedMemorySuccess ? (
                <>
                  <Check className="w-4 h-4 text-emerald-400" />
                  <span>تم الحفظ!</span>
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  <span>{savingMemory ? "جاري الحفظ..." : "حفظ الذاكرة"}</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* API Credentials Settings */}
        <div className="rounded-2xl border border-border glass-panel p-6 flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-border/50 pb-3">
              <div className="flex items-center gap-3">
                <Key className="w-6 h-6 text-accent" />
                <h3 className="font-bold text-white text-lg">مفاتيح ربط الذكاء الاصطناعي (API Keys)</h3>
              </div>
              
              <button 
                onClick={() => setShowKeys(!showKeys)}
                className="text-zinc-500 hover:text-zinc-300 transition-colors"
                title={showKeys ? "إخفاء المفاتيح" : "إظهار المفاتيح"}
              >
                {showKeys ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>

            <p className="text-xs text-zinc-400">
              أدخل مفاتيح الـ API الخاصة بك لتوليد المحتوى الحقيقي. يتم حفظ هذه البيانات محلياً في متصفحك ولا تُشارك مع أي طرف آخر.
            </p>

            {/* OpenAI API Key */}
            <div className="space-y-2 text-right">
              <label className="text-xs font-bold text-zinc-300 block">OpenAI API Key</label>
              <input
                type={showKeys ? "text" : "password"}
                value={openaiKey}
                onChange={(e) => setOpenaiKey(e.target.value)}
                placeholder="sk-..."
                className="w-full bg-zinc-950/50 border border-border rounded-xl px-4 py-3 text-sm text-zinc-200 placeholder-zinc-700 focus:outline-none focus:border-accent/50 transition-colors"
              />
            </div>

            {/* Gemini API Key */}
            <div className="space-y-2 text-right">
              <label className="text-xs font-bold text-zinc-300 block">Gemini API Key</label>
              <input
                type={showKeys ? "text" : "password"}
                value={geminiKey}
                onChange={(e) => setGeminiKey(e.target.value)}
                placeholder="AIzaSy..."
                className="w-full bg-zinc-950/50 border border-border rounded-xl px-4 py-3 text-sm text-zinc-200 placeholder-zinc-700 focus:outline-none focus:border-accent/50 transition-colors"
              />
            </div>

            {/* Claude API Key */}
            <div className="space-y-2 text-right">
              <label className="text-xs font-bold text-zinc-300 block">Anthropic Claude API Key</label>
              <input
                type={showKeys ? "text" : "password"}
                value={claudeKey}
                onChange={(e) => setClaudeKey(e.target.value)}
                placeholder="sk-ant-..."
                className="w-full bg-zinc-950/50 border border-border rounded-xl px-4 py-3 text-sm text-zinc-200 placeholder-zinc-700 focus:outline-none focus:border-accent/50 transition-colors"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-border/50 flex justify-between items-center">
            <span className="text-xs text-zinc-500 font-medium">سيتم استخدام مفتاح Gemini الموثق محلياً كخيار أول.</span>
            <button
              onClick={handleSaveKeys}
              disabled={savingKeys}
              className="flex items-center gap-2 px-5 py-2.5 bg-accent hover:bg-accent/95 text-white rounded-xl text-xs font-bold transition-all disabled:opacity-50"
            >
              {savedKeysSuccess ? (
                <>
                  <Check className="w-4 h-4 text-emerald-400" />
                  <span>تم الحفظ!</span>
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  <span>{savingKeys ? "جاري الحفظ..." : "حفظ مفاتيح الربط"}</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </motion.div>
  );
}