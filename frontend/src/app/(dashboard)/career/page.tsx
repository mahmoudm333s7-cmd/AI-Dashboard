"use client";

import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Briefcase, 
  UploadCloud, 
  FileText, 
  Sparkles, 
  CheckCircle2, 
  GraduationCap, 
  Award, 
  FileJson,
  Activity,
  AlertTriangle,
  Code2,
  Copy,
  Check
} from "lucide-react";
import { useLanguage } from "@/lib/LanguageContext";
import { apiRequest } from "@/lib/api";

export default function CareerPage() {
  const { language, t, dir } = useLanguage();
  const [file, setFile] = useState<File | null>(null);
  const [jd, setJd] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [taskId, setTaskId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"profile" | "ats" | "gap" | "branding">("profile");
  const [analysisResult, setAnalysisResult] = useState<any>(null);
  const [history, setHistory] = useState<any[]>([]);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  // Load history
  useEffect(() => {
    async function loadHistory() {
      try {
        const data = await apiRequest("/career/history");
        if (Array.isArray(data)) {
          setHistory(data);
        }
      } catch (err) {
        console.error("Failed to load career history", err);
      }
    }
    loadHistory();
  }, [analysisResult]);

  // Polling task status
  useEffect(() => {
    if (!taskId) return;

    let timer: NodeJS.Timeout;

    async function poll() {
      try {
        const data = await apiRequest(`/career/task/${taskId}`);
        setProgress(data.progress || 0);

        if (data.status === "completed" && data.result) {
          setAnalysisResult(data.result);
          setIsLoading(false);
          setTaskId(null);
        } else if (data.status === "failed") {
          setError(data.error || "An error occurred during multi-agent orchestration.");
          setIsLoading(false);
          setTaskId(null);
        } else {
          // Poll again in 1.5s
          timer = setTimeout(poll, 1500);
        }
      } catch (err: any) {
        setError(err.message || "Failed to contact task agent.");
        setIsLoading(false);
        setTaskId(null);
      }
    }

    poll();

    return () => clearTimeout(timer);
  }, [taskId]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
    }
  };

  const handleStartAnalysis = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return;

    setIsLoading(true);
    setProgress(0);
    setError(null);
    setAnalysisResult(null);

    const formData = new FormData();
    formData.append("file", file);
    if (jd.trim()) {
      formData.append("jd", jd);
    }

    try {
      // Since apiRequest helper uses application/json headers by default,
      // we perform direct fetch for multipart/form-data with authorization token.
      const token = localStorage.getItem("saas_auth_token");
      const headers: Record<string, string> = {};
      if (token) {
        headers["Authorization"] = `Bearer ${token}`;
      }

      // If backend is not available, trigger mock task simulation
      let data;
      try {
        const res = await fetch("http://localhost:8000/api/v1/career/analyze", {
          method: "POST",
          headers,
          body: formData
        });
        if (!res.ok) throw new Error("Backend unavailable");
        data = await res.json();
      } catch {
        // Fallback mock call
        data = await apiRequest("/career/analyze", { method: "POST" });
      }

      if (data && data.task_id) {
        setTaskId(data.task_id);
      } else {
        throw new Error("Invalid response received.");
      }
    } catch (err: any) {
      setError(err.message || "Connection refused by Career Agent.");
      setIsLoading(false);
    }
  };

  const copyToClipboard = (text: string, idx: number) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(idx);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  // Translations
  const tr = {
    title: language === "ar" ? "معمار المسار المهني (Career Architect)" : "Career Architect AI Platform",
    subtitle: language === "ar" ? "نظام أتمتة المسار المهني المبني على Multi-Agent Orchestration للتوافق الأمثل." : "Orchestrate your professional path, compute job fit, and build branding stories.",
    uploadTitle: language === "ar" ? "1. ارفع سيرتك الذاتية (Resume)" : "1. Upload Your Resume (CV)",
    uploadDesc: language === "ar" ? "ارفع ملف بصيغة TXT يحتوي على سيرتك الذاتية." : "Upload a TXT resume file containing your profile.",
    dragText: language === "ar" ? "اسحب الملف هنا أو اضغط للاختيار" : "Drag and drop your file, or click to browse",
    fileLoaded: language === "ar" ? "تم تحميل الملف بنجاح:" : "File loaded successfully:",
    jdTitle: language === "ar" ? "2. أدخل وصف الوظيفة (اختياري - لتفعيل الـ ATS)" : "2. Paste Job Description (Optional - Enables ATS)",
    jdPlaceholder: language === "ar" ? "الصق وصف الوظيفة المستهدفة هنا لمطابقتها مع مهاراتك ومعرفة نسبة التوافق..." : "Paste the target job description (JD) here to calculate alignment, skill gaps, and ATS score...",
    btnAnalyze: language === "ar" ? "أطلق وكلاء التحليل المهني" : "Launch Career Orchestrator Agents",
    analyzing: language === "ar" ? "جاري تشغيل وكلاء الـ AI..." : "Running AI Specialist Agents...",
    progressText: language === "ar" ? "خطوات التنفيذ النشطة:" : "Active Multi-Agent Workflow State:",
    errorHeader: language === "ar" ? "فشل التحليل" : "Analysis Failure",
    tabs: {
      profile: language === "ar" ? "تحليل الكيانات (Profile)" : "Profile Architect",
      ats: language === "ar" ? "تقييم الـ ATS" : "ATS & Fit",
      gap: language === "ar" ? "فجوة المهارات (Skill Gap)" : "Skill Gap Scout",
      branding: language === "ar" ? "صناعة العلامة (Branding)" : "Branding Coach"
    },
    resultsHeader: language === "ar" ? "مخرجات لوحة تحكم المهنة الذكية" : "Career Intelligence Dashboard Output",
    overallScore: language === "ar" ? "درجة التوافق (ATS Score)" : "ATS Compatibility Score",
    summaryTitle: language === "ar" ? "ملخص البروفايل" : "Executive Profile Summary",
    extractedSkills: language === "ar" ? "المهارات المستخرجة" : "Extracted Technical Skills",
    rolesTitle: language === "ar" ? "المسارات الوظيفية" : "Career Timeline Roles",
    achievementsTitle: language === "ar" ? "الإنجازات المرصودة" : "Extracted Achievements",
    matchedSkills: language === "ar" ? "المهارات المتوافقة" : "Matched Skills",
    missingSkills: language === "ar" ? "المهارات المطلوبة المفقودة" : "Missing Skills / Gaps",
    formattingTips: language === "ar" ? "ملاحظات التنسيق والهيكلة" : "CV Formatting Feedback",
    starFeedback: language === "ar" ? "تقييم منهجية STAR للإنجازات" : "STAR Achievement Feedback",
    overallRecs: language === "ar" ? "خطوات التحسين الفورية للقبول" : "Strategic CV Improvements",
    learningTitle: language === "ar" ? "خطة التعلم المصغرة الموصى بها (Micro-learning)" : "Actionable Micro-Learning Path",
    learningDesc: language === "ar" ? "خطوات صغيرة مخصصة لسد الفجوات المهارية مع تقدير الزمن." : "A curated step-by-step curriculum to target and bridge your skill gaps.",
    starSectionTitle: language === "ar" ? "صياغة الإنجازات الاحترافية (STAR Method)" : "Rewritten STAR Accomplishments",
    starSectionDesc: language === "ar" ? "قم بنسخ هذه الصياغة الجديدة لزيادة قوة سيرتك الذاتية أمام مدراء التوظيف:" : "Upgrade your CV by substituting original descriptions with these recruiter-optimized STAR versions:",
    originalLabel: language === "ar" ? "الصياغة الأصلية:" : "Original description:",
    starLabel: language === "ar" ? "صياغة STAR المقترحة:" : "Proposed STAR version:",
    historyTitle: language === "ar" ? "سجل التحليلات المهنية السابقة" : "Historical Career Insights",
    noHistory: language === "ar" ? "لا يوجد تاريخ عمليات سابقة." : "No previous analyses found.",
    noJdInfo: language === "ar" ? "لم يتم إدخال وصف وظيفي (JD)، تم إلغاء فحص الـ ATS وفجوة المهارات لتوفير الاستهلاك وتسريع العملية." : "No Job Description provided. ATS matching and Skill Gap discovery skipped to optimize token consumption."
  };

  // Framer Motion variants for stagger
  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1
      }
    }
  };

  const itemVariants = {
    hidden: { y: 15, opacity: 0 },
    show: { y: 0, opacity: 1, transition: { type: "spring", stiffness: 100 } }
  };

  return (
    <div className="space-y-8" dir={dir}>
      
      {/* Header section */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-white flex items-center gap-2 tracking-tight">
            <div className="p-2 rounded-xl bg-primary/20 border border-primary/30 text-primary">
              <Briefcase className="w-5 h-5 pulse-glowing-indicator" />
            </div>
            {tr.title}
          </h1>
          <p className="text-xs text-zinc-400 mt-1">{tr.subtitle}</p>
        </div>
      </div>

      {/* Input Stage Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Upload & JD forms */}
        <div className="lg:col-span-2 space-y-6">
          <form onSubmit={handleStartAnalysis} className="rounded-2xl border border-border glass-panel p-6 space-y-6">
            
            {/* Resume Upload */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-white flex items-center gap-1.5">
                <FileText className="w-4 h-4 text-primary" />
                {tr.uploadTitle}
              </label>
              <div className="border border-dashed border-border/60 hover:border-primary/60 rounded-xl p-6 text-center cursor-pointer transition-all relative overflow-hidden bg-zinc-950/20 group">
                <input 
                  type="file" 
                  accept=".txt" 
                  onChange={handleFileChange}
                  className="absolute inset-0 opacity-0 cursor-pointer"
                  disabled={isLoading}
                />
                <UploadCloud className="w-8 h-8 mx-auto text-zinc-400 group-hover:text-primary transition-colors mb-2" />
                <span className="text-xs font-medium text-zinc-350 block">{tr.dragText}</span>
                <span className="text-[10px] text-zinc-500 mt-1 block">{tr.uploadDesc}</span>
              </div>
              {file && (
                <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                  <div className="text-[10px] text-emerald-300 font-mono truncate">
                    {tr.fileLoaded} <span className="text-white font-bold">{file.name}</span>
                  </div>
                </div>
              )}
            </div>

            {/* Job Description Textarea */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-white flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-accent" />
                {tr.jdTitle}
              </label>
              <textarea
                value={jd}
                onChange={(e) => setJd(e.target.value)}
                placeholder={tr.jdPlaceholder}
                className="w-full h-44 rounded-xl border border-border bg-zinc-950/50 p-4 text-xs text-white placeholder-zinc-550 focus:border-primary outline-none transition-all resize-none leading-relaxed"
                disabled={isLoading}
              />
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isLoading || !file}
              className={`w-full py-4 rounded-xl font-bold text-xs transition-all flex items-center justify-center gap-2 cursor-pointer ${
                isLoading || !file 
                  ? "bg-zinc-800 text-zinc-500 border border-border/40 cursor-not-allowed" 
                  : "bg-primary hover:bg-violet-650 text-white shadow-lg shadow-primary/20"
              }`}
            >
              <Activity className={`w-4 h-4 ${isLoading ? "animate-spin" : ""}`} />
              {isLoading ? tr.analyzing : tr.btnAnalyze}
            </button>

          </form>
        </div>

        {/* Real-time Status Card & Progress */}
        <div className="space-y-6">
          <div className="rounded-2xl border border-border glass-panel p-6 space-y-6 h-full flex flex-col justify-between">
            <div className="space-y-4">
              <h3 className="text-sm font-extrabold text-white flex items-center gap-1.5 border-b border-border/40 pb-3">
                <Activity className="w-4.5 h-4.5 text-primary" />
                {tr.progressText}
              </h3>

              <div className="space-y-4 py-2">
                {/* Agent 1 State */}
                <div className="flex items-center justify-between text-xs">
                  <span className="text-zinc-400">🕵️ Profile Anonymizer & Extractor</span>
                  <span className={`font-mono text-[10px] font-bold ${progress >= 30 ? "text-emerald-400" : isLoading ? "text-primary animate-pulse" : "text-zinc-650"}`}>
                    {progress >= 30 ? "DONE" : isLoading ? "ACTIVE" : "IDLE"}
                  </span>
                </div>

                {/* Agent 2 State */}
                <div className="flex items-center justify-between text-xs">
                  <span className="text-zinc-400">📊 ATS & Fit Analyst</span>
                  <span className={`font-mono text-[10px] font-bold ${!jd ? "text-zinc-600" : progress >= 60 ? "text-emerald-400" : isLoading && progress >= 30 ? "text-primary animate-pulse" : "text-zinc-650"}`}>
                    {!jd ? "SKIPPED" : progress >= 60 ? "DONE" : isLoading && progress >= 30 ? "ACTIVE" : "IDLE"}
                  </span>
                </div>

                {/* Agent 3 State */}
                <div className="flex items-center justify-between text-xs">
                  <span className="text-zinc-400">⚡ Skill Gap Scout</span>
                  <span className={`font-mono text-[10px] font-bold ${!jd ? "text-zinc-600" : progress >= 80 ? "text-emerald-400" : isLoading && progress >= 60 ? "text-primary animate-pulse" : "text-zinc-650"}`}>
                    {!jd ? "SKIPPED" : progress >= 80 ? "DONE" : isLoading && progress >= 60 ? "ACTIVE" : "IDLE"}
                  </span>
                </div>

                {/* Agent 4 State */}
                <div className="flex items-center justify-between text-xs">
                  <span className="text-zinc-400">🏆 STAR Branding Coach</span>
                  <span className={`font-mono text-[10px] font-bold ${progress >= 100 ? "text-emerald-400" : isLoading && progress >= 80 ? "text-primary animate-pulse" : "text-zinc-650"}`}>
                    {progress >= 100 ? "DONE" : isLoading && progress >= 80 ? "ACTIVE" : "IDLE"}
                  </span>
                </div>
              </div>
            </div>

            {/* Glowing progress bar */}
            {isLoading && (
              <div className="space-y-2 pt-4">
                <div className="h-1.5 w-full bg-zinc-900 rounded-full overflow-hidden border border-border/40">
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: `${progress}%` }}
                    transition={{ duration: 0.3 }}
                    className="h-full bg-gradient-to-r from-primary to-accent relative"
                  >
                    <div className="absolute right-0 top-0 bottom-0 w-3 bg-white blur-sm opacity-50 animate-pulse" />
                  </motion.div>
                </div>
                <div className="flex justify-between text-[10px] font-mono text-zinc-400">
                  <span>Progress</span>
                  <span>{progress}%</span>
                </div>
              </div>
            )}
            
            {error && (
              <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 space-y-1">
                <div className="flex items-center gap-1.5 text-xs font-bold">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  {tr.errorHeader}
                </div>
                <p className="text-[10px] font-mono leading-relaxed">{error}</p>
              </div>
            )}
          </div>
        </div>

      </div>

      {/* Main Results View Dashboard */}
      <AnimatePresence mode="wait">
        {analysisResult && (
          <motion.div 
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -30 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="space-y-6"
          >
            <div className="border-b border-border/40 pb-2">
              <h2 className="text-lg font-extrabold text-white flex items-center gap-2">
                <Award className="w-5 h-5 text-accent" />
                {tr.resultsHeader}
              </h2>
            </div>

            {/* Custom Tab selectors */}
            <div className="flex flex-wrap gap-2 border-b border-border/40 pb-3">
              {(Object.keys(tr.tabs) as Array<keyof typeof tr.tabs>).map((tabKey) => {
                const isActive = activeTab === tabKey;
                // Don't show ATS & SkillGap if skipped
                if (!analysisResult.has_jd && (tabKey === "ats" || tabKey === "gap")) {
                  return null;
                }

                return (
                  <button
                    key={tabKey}
                    onClick={() => setActiveTab(tabKey)}
                    className={`px-4 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                      isActive 
                        ? "bg-primary border-primary text-white shadow-md shadow-primary/10" 
                        : "bg-zinc-950/20 border-border hover:border-zinc-800 text-zinc-450 hover:text-white"
                    }`}
                  >
                    {tr.tabs[tabKey]}
                  </button>
                );
              })}
            </div>

            {/* Warning if JD missing */}
            {!analysisResult.has_jd && (
              <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-300 text-[10px] leading-relaxed flex items-center gap-2">
                <AlertTriangle className="w-4.5 h-4.5 text-amber-400 shrink-0" />
                {tr.noJdInfo}
              </div>
            )}

            {/* TAB CONTENTS WITH STAGGER ANIMATIONS */}
            <div className="min-h-[300px]">
              
              {/* Profile Architect Tab */}
              {activeTab === "profile" && (
                <motion.div 
                  variants={containerVariants}
                  initial="hidden"
                  animate="show"
                  className="grid grid-cols-1 lg:grid-cols-3 gap-6"
                >
                  
                  {/* Left panel: Executive Summary & Skills */}
                  <div className="lg:col-span-2 space-y-6">
                    <motion.div variants={itemVariants} className="rounded-2xl border border-border glass-panel p-6 space-y-3">
                      <h3 className="text-sm font-extrabold text-white border-b border-border/40 pb-2">
                        {tr.summaryTitle}
                      </h3>
                      <p className="text-xs text-zinc-300 leading-relaxed font-medium">
                        {analysisResult.profile?.summary}
                      </p>
                    </motion.div>

                    <motion.div variants={itemVariants} className="rounded-2xl border border-border glass-panel p-6 space-y-4">
                      <h3 className="text-sm font-extrabold text-white border-b border-border/40 pb-2">
                        {tr.extractedSkills}
                      </h3>
                      <div className="flex flex-wrap gap-2">
                        {analysisResult.profile?.skills?.map((skill: string, index: number) => (
                          <span 
                            key={index} 
                            className="px-3 py-1.5 rounded-lg bg-primary/10 border border-primary/20 text-primary font-mono text-[10px] font-bold"
                          >
                            {skill}
                          </span>
                        ))}
                      </div>
                    </motion.div>
                  </div>

                  {/* Right panel: Roles & Achievements */}
                  <div className="space-y-6">
                    <motion.div variants={itemVariants} className="rounded-2xl border border-border glass-panel p-6 space-y-4">
                      <h3 className="text-sm font-extrabold text-white border-b border-border/40 pb-2">
                        {tr.rolesTitle}
                      </h3>
                      <div className="space-y-3">
                        {analysisResult.profile?.roles?.map((role: string, index: number) => (
                          <div key={index} className="flex items-center gap-2 text-xs font-semibold text-zinc-350">
                            <div className="w-1.5 h-1.5 rounded-full bg-accent" />
                            <span>{role}</span>
                          </div>
                        ))}
                      </div>
                    </motion.div>

                    <motion.div variants={itemVariants} className="rounded-2xl border border-border glass-panel p-6 space-y-4">
                      <h3 className="text-sm font-extrabold text-white border-b border-border/40 pb-2">
                        {tr.achievementsTitle}
                      </h3>
                      <div className="space-y-3">
                        {analysisResult.profile?.achievements?.map((ach: string, index: number) => (
                          <div key={index} className="text-xs text-zinc-400 leading-relaxed border-l-2 border-primary/45 pl-3 py-0.5">
                            {ach}
                          </div>
                        ))}
                      </div>
                    </motion.div>
                  </div>

                </motion.div>
              )}

              {/* ATS Evaluator Tab */}
              {activeTab === "ats" && analysisResult.ats && (
                <motion.div 
                  variants={containerVariants}
                  initial="hidden"
                  animate="show"
                  className="grid grid-cols-1 lg:grid-cols-3 gap-6"
                >
                  
                  {/* ATS Compatibility Dial */}
                  <motion.div variants={itemVariants} className="rounded-2xl border border-border glass-panel p-6 flex flex-col items-center justify-center text-center space-y-4">
                    <h3 className="text-sm font-extrabold text-white">
                      {tr.overallScore}
                    </h3>
                    <div className="relative w-36 h-36 flex items-center justify-center">
                      {/* Dial Circle */}
                      <svg className="w-full h-full transform -rotate-90">
                        <circle 
                          cx="72" cy="72" r="60" 
                          stroke="rgba(255,255,255,0.05)" 
                          strokeWidth="10" 
                          fill="transparent" 
                        />
                        <motion.circle 
                          cx="72" cy="72" r="60" 
                          stroke="var(--color-primary)" 
                          strokeWidth="10" 
                          fill="transparent" 
                          strokeDasharray="377"
                          initial={{ strokeDashoffset: 377 }}
                          animate={{ strokeDashoffset: 377 - (377 * analysisResult.ats.ats_score) / 100 }}
                          transition={{ duration: 1, ease: "easeOut" }}
                          style={{ stroke: "rgb(139, 92, 246)" }}
                        />
                      </svg>
                      <div className="absolute font-mono text-3xl font-extrabold text-white">
                        {analysisResult.ats.ats_score}%
                      </div>
                    </div>
                  </motion.div>

                  {/* Skills Alignment */}
                  <div className="lg:col-span-2 space-y-6">
                    <motion.div variants={itemVariants} className="rounded-2xl border border-border glass-panel p-6 space-y-4">
                      <h3 className="text-sm font-extrabold text-white border-b border-border/40 pb-2">
                        {tr.matchedSkills}
                      </h3>
                      <div className="flex flex-wrap gap-2">
                        {analysisResult.ats.skills_match?.map((skill: string, idx: number) => (
                          <span key={idx} className="px-2.5 py-1 rounded bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 font-mono text-[10px] font-bold">
                            {skill}
                          </span>
                        ))}
                      </div>
                    </motion.div>

                    <motion.div variants={itemVariants} className="rounded-2xl border border-border glass-panel p-6 space-y-4">
                      <h3 className="text-sm font-extrabold text-white border-b border-border/40 pb-2">
                        {tr.missingSkills}
                      </h3>
                      <div className="flex flex-wrap gap-2">
                        {analysisResult.ats.skills_missing?.map((skill: string, idx: number) => (
                          <span key={idx} className="px-2.5 py-1 rounded bg-rose-500/10 border border-rose-500/20 text-rose-450 font-mono text-[10px] font-bold">
                            {skill}
                          </span>
                        ))}
                      </div>
                    </motion.div>
                  </div>

                  {/* Recommendations and Feedback */}
                  <div className="lg:col-span-3 grid grid-cols-1 md:grid-cols-3 gap-6">
                    <motion.div variants={itemVariants} className="rounded-2xl border border-border glass-panel p-6 space-y-3">
                      <h3 className="text-xs font-bold text-white border-b border-border/20 pb-2 flex items-center gap-1.5">
                        <FileText className="w-4 h-4 text-primary" />
                        {tr.formattingTips}
                      </h3>
                      <ul className="space-y-2">
                        {analysisResult.ats.formatting_feedback?.map((f: string, idx: number) => (
                          <li key={idx} className="text-xs text-zinc-400 leading-relaxed">• {f}</li>
                        ))}
                      </ul>
                    </motion.div>

                    <motion.div variants={itemVariants} className="rounded-2xl border border-border glass-panel p-6 space-y-3">
                      <h3 className="text-xs font-bold text-white border-b border-border/20 pb-2 flex items-center gap-1.5">
                        <Award className="w-4 h-4 text-accent" />
                        {tr.starFeedback}
                      </h3>
                      <ul className="space-y-2">
                        {analysisResult.ats.star_methodology_feedback?.map((f: string, idx: number) => (
                          <li key={idx} className="text-xs text-zinc-400 leading-relaxed">• {f}</li>
                        ))}
                      </ul>
                    </motion.div>

                    <motion.div variants={itemVariants} className="rounded-2xl border border-border glass-panel p-6 space-y-3">
                      <h3 className="text-xs font-bold text-white border-b border-border/20 pb-2 flex items-center gap-1.5">
                        <Sparkles className="w-4 h-4 text-amber-500" />
                        {tr.overallRecs}
                      </h3>
                      <ul className="space-y-2">
                        {analysisResult.ats.overall_suggestions?.map((f: string, idx: number) => (
                          <li key={idx} className="text-xs text-zinc-300 leading-relaxed font-medium">• {f}</li>
                        ))}
                      </ul>
                    </motion.div>
                  </div>

                </motion.div>
              )}

              {/* Skill Gap & Micro-Learning Roadmap */}
              {activeTab === "gap" && analysisResult.skill_gap && (
                <motion.div 
                  variants={containerVariants}
                  initial="hidden"
                  animate="show"
                  className="space-y-6"
                >
                  <motion.div variants={itemVariants} className="rounded-2xl border border-border glass-panel p-6 space-y-4">
                    <h3 className="text-sm font-extrabold text-white flex items-center gap-1.5">
                      <GraduationCap className="w-5 h-5 text-primary" />
                      {tr.learningTitle}
                    </h3>
                    <p className="text-xs text-zinc-450">{tr.learningDesc}</p>

                    <div className="relative border-l border-border/60 pl-6 ml-3 space-y-8 pt-4">
                      {analysisResult.skill_gap.micro_learning_path?.map((step: any, idx: number) => (
                        <div key={idx} className="relative space-y-1">
                          
                          {/* Timeline node icon */}
                          <div className="absolute -left-[35px] top-0.5 p-1 rounded-full bg-background border border-primary text-primary">
                            <Code2 className="w-3.5 h-3.5" />
                          </div>

                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                            <h4 className="text-xs font-extrabold text-white">{step.topic}</h4>
                            <div className="flex items-center gap-2 text-[9px] font-mono font-bold">
                              <span className="px-2 py-0.5 rounded bg-primary/10 border border-primary/20 text-primary">{step.resource_type}</span>
                              <span className="px-2 py-0.5 rounded bg-zinc-900 border border-border text-zinc-400">{step.estimated_time}</span>
                            </div>
                          </div>
                          <p className="text-[11px] text-zinc-400 leading-relaxed">{step.description}</p>
                        </div>
                      ))}
                    </div>
                  </motion.div>
                </motion.div>
              )}

              {/* Branding Coach (STAR Achievements Copy Cards) */}
              {activeTab === "branding" && analysisResult.branding && (
                <motion.div 
                  variants={containerVariants}
                  initial="hidden"
                  animate="show"
                  className="space-y-6"
                >
                  <div className="space-y-2">
                    <h3 className="text-sm font-extrabold text-white">
                      {tr.starSectionTitle}
                    </h3>
                    <p className="text-xs text-zinc-450">
                      {tr.starSectionDesc}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-6">
                    {analysisResult.branding.star_achievements?.map((item: any, idx: number) => (
                      <motion.div 
                        key={idx} 
                        variants={itemVariants}
                        className="rounded-2xl border border-border glass-panel p-5 space-y-4 bg-zinc-950/10 hover:border-zinc-800 transition-colors"
                      >
                        {/* Original */}
                        <div className="space-y-1">
                          <span className="text-[10px] font-bold text-zinc-550 block">{tr.originalLabel}</span>
                          <p className="text-xs text-zinc-400 italic">"{item.original}"</p>
                        </div>

                        {/* STAR version */}
                        <div className="p-4 rounded-xl bg-primary/5 border border-primary/15 space-y-2 relative group/card">
                          <span className="text-[10px] font-bold text-primary block">{tr.starLabel}</span>
                          <p className="text-xs text-zinc-200 leading-relaxed font-semibold pr-10">
                            {item.star_version}
                          </p>

                          {/* Copy trigger */}
                          <button
                            onClick={() => copyToClipboard(item.star_version, idx)}
                            className="absolute top-3 right-3 p-1.5 rounded-lg border border-border bg-zinc-950 hover:bg-zinc-900 text-zinc-400 hover:text-white transition-colors cursor-pointer"
                          >
                            {copiedIndex === idx ? (
                              <Check className="w-3.5 h-3.5 text-emerald-500" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      </motion.div>
                    ))}
                  </div>

                </motion.div>
              )}

            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* History log block */}
      <div className="rounded-2xl border border-border glass-panel p-6 space-y-4">
        <h3 className="text-sm font-extrabold text-white border-b border-border/40 pb-2">
          {tr.historyTitle}
        </h3>
        {history.length === 0 ? (
          <p className="text-xs text-zinc-500">{tr.noHistory}</p>
        ) : (
          <div className="space-y-3">
            {history.map((h) => (
              <div 
                key={h.id} 
                className="flex items-center justify-between p-3.5 rounded-xl border border-border/40 bg-zinc-950/20 text-xs hover:border-zinc-800 transition-colors"
              >
                <div className="space-y-1">
                  <div className="font-extrabold text-white">{h.jd_title}</div>
                  <div className="text-[9px] font-mono text-zinc-500">
                    {h.resume_filename} • {new Date(h.timestamp).toLocaleString()}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {h.ats_score > 0 && (
                    <span className="px-2 py-0.5 rounded bg-primary/10 border border-primary/20 text-primary text-[10px] font-mono font-bold">
                      ATS: {h.ats_score}%
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

    </div>
  );
}
