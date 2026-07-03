"use client";

import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  ResponsiveContainer, 
  RadarChart, 
  PolarGrid, 
  PolarAngleAxis, 
  PolarRadiusAxis, 
  Radar,
  PieChart,
  Pie,
  Cell
} from "recharts";
import { 
  BarChart3, 
  TrendingUp, 
  PieChart as PieIcon, 
  Activity, 
  Sparkles
} from "lucide-react";
import { Linkedin, Youtube, Instagram, Facebook } from "@/components/BrandIcons";
import { apiRequest } from "@/lib/api";

export default function AnalyticsPage() {
  const [platform, setPlatform] = useState("linkedin");
  const [insight, setInsight] = useState<any>({
    why_successful: "جاري التحميل...",
    why_failed: "جاري التحميل...",
    what_to_publish_next: "جاري التحميل...",
    suggested_hashtags: [],
    optimal_posting_time: "جاري التحميل..."
  });

  const fetchInsights = async () => {
    try {
      const data = await apiRequest(`/ai/insights?platform=${platform}`);
      setInsight(data);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchInsights();
  }, [platform]);

  // Platforms attributes comparison data
  const radarData = {
    linkedin: [
      { subject: "المشاهدات", A: 120, fullMark: 150 },
      { subject: "الإعجابات", A: 98, fullMark: 150 },
      { subject: "التعليقات", A: 86, fullMark: 150 },
      { subject: "المشاركات", A: 99, fullMark: 150 },
      { subject: "الحفظ", A: 65, fullMark: 150 }
    ],
    youtube: [
      { subject: "المشاهدات", A: 150, fullMark: 150 },
      { subject: "الإعجابات", A: 110, fullMark: 150 },
      { subject: "التعليقات", A: 95, fullMark: 150 },
      { subject: "المشاركات", A: 70, fullMark: 150 },
      { subject: "الحفظ", A: 40, fullMark: 150 }
    ],
    instagram: [
      { subject: "المشاهدات", A: 70, fullMark: 150 },
      { subject: "الإعجابات", A: 130, fullMark: 150 },
      { subject: "التعليقات", A: 60, fullMark: 150 },
      { subject: "المشاركات", A: 45, fullMark: 150 },
      { subject: "الحفظ", A: 120, fullMark: 150 }
    ],
    facebook: [
      { subject: "المشاهدات", A: 60, fullMark: 150 },
      { subject: "الإعجابات", A: 80, fullMark: 150 },
      { subject: "التعليقات", A: 50, fullMark: 150 },
      { subject: "المشاركات", A: 55, fullMark: 150 },
      { subject: "الحفظ", A: 30, fullMark: 150 }
    ]
  };

  // Views BarChart data per day
  const barData = [
    { day: "السبت", views: platform === "linkedin" ? 18000 : platform === "youtube" ? 28000 : 9200 },
    { day: "الأحد", views: platform === "linkedin" ? 22000 : platform === "youtube" ? 31000 : 11000 },
    { day: "الإثنين", views: platform === "linkedin" ? 21000 : platform === "youtube" ? 24000 : 8500 },
    { day: "الثلاثاء", views: platform === "linkedin" ? 34000 : platform === "youtube" ? 42000 : 14000 },
    { day: "الأربعاء", views: platform === "linkedin" ? 28000 : platform === "youtube" ? 36000 : 12000 },
    { day: "الخميس", views: platform === "linkedin" ? 45000 : platform === "youtube" ? 52000 : 18500 },
    { day: "الجمعة", views: platform === "linkedin" ? 41000 : platform === "youtube" ? 48000 : 16000 }
  ];

  // Sentiment distribution
  const sentimentData = [
    { name: "إيجابي", value: 72, color: "#10b981" },
    { name: "حيادي", value: 21, color: "#3f3f46" },
    { name: "سلبي", value: 7, color: "#f43f5e" }
  ];

  const renderPlatformIcon = (plat: string) => {
    switch (plat) {
      case "linkedin": return <Linkedin className="w-5 h-5" />;
      case "youtube": return <Youtube className="w-5 h-5" />;
      case "instagram": return <Instagram className="w-5 h-5" />;
      default: return <Facebook className="w-5 h-5" />;
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="space-y-8"
      dir={dir}
    >
      {/* Title */}
      <div className={`flex flex-col md:flex-row md:items-center justify-between gap-4 ${dir === "rtl" ? "text-right" : "text-left"}`}>
        <div>
          <h1 className="text-3xl font-extrabold text-white tracking-tight">
            {language === "ar" ? "تحليلات القنوات المفصلة" : "Detailed Channel Analytics"}
          </h1>
          <p className="text-sm text-zinc-400 mt-1">
            {language === "ar" ? "تتبع جودة المشاهدات، مستويات التفاعل، والمشاعر العامة لجمهورك بشكل مفصل." : "Track view quality, engagement levels, and overall audience sentiment in detail."}
          </p>
        </div>

        {/* Tab switchers */}
        <div className="flex gap-1.5 p-1 rounded-xl bg-zinc-900 border border-border h-fit">
          {["linkedin", "youtube", "instagram", "facebook"].map((plat) => (
            <button
              key={plat}
              onClick={() => setPlatform(plat)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all capitalize ${
                platform === plat 
                  ? "bg-primary text-white" 
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              {renderPlatformIcon(plat)}
              <span className="hidden sm:inline">{plat}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Main Grid: Bar Chart & Radar Balance */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Weekly reach BarChart */}
        <div className="rounded-2xl border border-border glass-panel p-6 lg:col-span-2 flex flex-col justify-between h-[380px]">
          <div className="flex items-center gap-2 mb-4">
            <BarChart3 className="w-4 h-4 text-primary" />
            <h3 className="font-bold text-white text-base">إحصائيات الوصول الأسبوعي</h3>
          </div>
          <div className="flex-1 min-h-0">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={barData}>
                <XAxis 
                  dataKey="day" 
                  stroke="#52525b" 
                  fontSize={10} 
                  tickLine={false} 
                  axisLine={false}
                  dy={10}
                />
                <Tooltip 
                  contentStyle={{ backgroundColor: "#121215", borderColor: "#27272a", borderRadius: "12px", color: "#ffffff", textAlign: "right" }}
                />
                <Bar 
                  dataKey="views" 
                  fill="var(--primary)" 
                  radius={[6, 6, 0, 0]}
                  maxBarSize={32}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Interaction metrics RadarChart */}
        <div className="rounded-2xl border border-border glass-panel p-6 flex flex-col justify-between h-[380px]">
          <div className="flex items-center gap-2 mb-2">
            <Activity className="w-4 h-4 text-accent" />
            <h3 className="font-bold text-white text-base">توازن التفاعل والتأثير</h3>
          </div>
          <div className="flex-1 min-h-0 flex items-center justify-center">
            <ResponsiveContainer width="100%" height="90%">
              <RadarChart cx="50%" cy="50%" outerRadius="70%" data={(radarData as any)[platform]}>
                <PolarGrid stroke="#27272a" />
                <PolarAngleAxis dataKey="subject" stroke="#a1a1aa" fontSize={10} />
                <Radar 
                  name="النقاط" 
                  dataKey="A" 
                  stroke="var(--accent)" 
                  fill="var(--accent)" 
                  fillOpacity={0.2} 
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>

      </div>

      {/* Grid: Sentiment breakdown & AI insights recommendations */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Sentiment PieChart */}
        <div className="rounded-2xl border border-border glass-panel p-6 flex flex-col justify-between h-[360px]">
          <div className="flex items-center gap-2 mb-4">
            <PieIcon className="w-4 h-4 text-emerald-400" />
            <h3 className="font-bold text-white text-base">تحليل مشاعر الجمهور</h3>
          </div>
          <div className="flex-1 min-h-0 flex items-center justify-center relative">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={sentimentData}
                  cx="50%"
                  cy="45%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {sentimentData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
            
            {/* Legend inside the box */}
            <div className="absolute bottom-2 flex justify-center w-full gap-4 text-[10px]">
              {sentimentData.map((item, idx) => (
                <div key={idx} className="flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-full block" style={{ backgroundColor: item.color }}></span>
                  <span className="text-zinc-300 font-bold">{item.name} ({item.value}%)</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* AI Insight report */}
        <div className="rounded-2xl border border-border glass-panel p-6 lg:col-span-2 flex flex-col justify-between h-[360px] overflow-y-auto">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-primary pulse-glowing-indicator" />
                <h3 className="font-bold text-white text-base">تحليل أداء {platform.toUpperCase()} بالذكاء الاصطناعي</h3>
              </div>
              <span className="text-[10px] bg-primary/20 text-primary border border-primary/30 px-2 py-0.5 rounded-full font-bold">نموذج الاستدلال مفعل</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1 text-right">
                <h4 className="text-xs font-bold text-emerald-400">🔥 نقاط القوة والنجاح:</h4>
                <p className="text-xs text-zinc-300 leading-relaxed">{insight.why_successful}</p>
              </div>

              <div className="space-y-1 text-right">
                <h4 className="text-xs font-bold text-rose-400">⚠️ نقاط الضعف والتحسين:</h4>
                <p className="text-xs text-zinc-300 leading-relaxed">{insight.why_failed}</p>
              </div>
            </div>

            <div className="mt-4 pt-4 border-t border-border/50 text-right">
              <h4 className="text-xs font-bold text-primary mb-1">🤖 ما الذي يجب كتابته ونشره تالياً؟</h4>
              <p className="text-xs text-zinc-300 leading-relaxed">{insight.what_to_publish_next}</p>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-border/50 text-xs">
            <div className="flex items-center gap-1.5">
              <span className="text-zinc-500">الهاشتاجات المقترحة:</span>
              <div className="flex gap-1">
                {insight.suggested_hashtags.map((tag: string, idx: number) => (
                  <span key={idx} className="bg-zinc-800 text-zinc-300 border border-zinc-700 px-2 py-0.5 rounded text-[10px]">
                    #{tag}
                  </span>
                ))}
              </div>
            </div>
            
            <div className="flex items-center gap-1">
              <span className="text-zinc-500">أفضل وقت للنشر:</span>
              <span className="font-bold text-white text-[11px]">{insight.optimal_posting_time}</span>
            </div>
          </div>
        </div>

      </div>
    </motion.div>
  );
}
