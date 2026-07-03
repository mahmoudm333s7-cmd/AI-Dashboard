"use client";

import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { 
  Sparkles, 
  ArrowUpRight, 
  Mail, 
  TrendingUp,
  RefreshCw,
  Zap,
  Activity
} from "lucide-react";
import { Linkedin, Youtube, Instagram } from "@/components/BrandIcons";
import DashboardKPIs from "@/components/DashboardKPIs";
import { apiRequest, PostMetric } from "@/lib/api";
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";
import { useLanguage } from "@/lib/LanguageContext";

export default function DashboardPage() {
  const [metrics, setMetrics] = useState<PostMetric[]>([]);
  const [loading, setLoading] = useState(true);
  const [activePlatformFilter, setActivePlatformFilter] = useState("all");
  const { t, dir, language } = useLanguage();

  const fetchMetrics = async () => {
    setLoading(true);
    try {
      const data = await apiRequest("/social/metrics");
      setMetrics(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMetrics();
  }, []);

  // Filter posts
  const filteredPosts = metrics.filter(m => 
    activePlatformFilter === "all" ? true : m.platform === activePlatformFilter
  );

  // Main visual charts mock data reflecting connected stats
  const chartsData = language === "ar" ? [
    { name: "السبت", views: 24000, interaction: 1800 },
    { name: "الأحد", views: 29000, interaction: 2400 },
    { name: "الإثنين", views: 27000, interaction: 2100 },
    { name: "الثلاثاء", views: 36000, interaction: 3100 },
    { name: "الأربعاء", views: 31000, interaction: 2200 },
    { name: "الخميس", views: 42000, interaction: 3800 },
    { name: "الجمعة", views: 48000, interaction: 4200 }
  ] : [
    { name: "Sat", views: 24000, interaction: 1800 },
    { name: "Sun", views: 29000, interaction: 2400 },
    { name: "Mon", views: 27000, interaction: 2100 },
    { name: "Tue", views: 36000, interaction: 3100 },
    { name: "Wed", views: 31000, interaction: 2200 },
    { name: "Thu", views: 42000, interaction: 3800 },
    { name: "Fri", views: 48000, interaction: 4200 }
  ];

  // Helper for platform icon
  const renderPlatformIcon = (platform: string) => {
    switch (platform.toLowerCase()) {
      case "linkedin": return <Linkedin className="w-4 h-4 text-sky-400" />;
      case "youtube": return <Youtube className="w-4 h-4 text-red-500" />;
      case "instagram": return <Instagram className="w-4 h-4 text-pink-400" />;
      default: return <Mail className="w-4 h-4 text-zinc-400" />;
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
      {/* Dynamic Greetings header */}
      <div className={`flex flex-col md:flex-row md:items-center justify-between gap-4 ${dir === "rtl" ? "text-right" : "text-left"}`}>
        <div>
          <h1 className="text-3xl font-extrabold text-white tracking-tight">{t.overviewTitle}</h1>
          <p className="text-sm text-zinc-400 mt-1">{t.overviewSubtitle}</p>
        </div>
        <button 
          onClick={fetchMetrics}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-zinc-900 border border-border hover:border-zinc-800 text-zinc-300 hover:text-white text-xs font-semibold transition-all self-start md:self-auto cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          {t.refreshBtn}
        </button>
      </div>

      {/* KPI Cards display row */}
      <DashboardKPIs />

      {/* Main Charts & Quick Insights Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Main interactive Performance Chart */}
        <div className={`rounded-2xl border border-border glass-panel p-6 lg:col-span-2 flex flex-col justify-between h-[420px] ${dir === "rtl" ? "text-right" : "text-left"}`}>
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-primary" />
              <h3 className="font-bold text-white text-base">{t.chartTitle}</h3>
            </div>
            <div className="flex gap-2">
              <span className="flex items-center gap-1.5 text-[10px] text-zinc-400">
                <span className="w-2.5 h-2.5 rounded-sm bg-primary block"></span> {t.chartViews}
              </span>
              <span className="flex items-center gap-1.5 text-[10px] text-zinc-400">
                <span className="w-2.5 h-2.5 rounded-sm bg-accent block"></span> {t.chartInteraction}
              </span>
            </div>
          </div>

          <div className="flex-1 min-h-0">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartsData}>
                <defs>
                  <linearGradient id="viewsGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--primary)" stopOpacity={0.25}/>
                    <stop offset="95%" stopColor="var(--primary)" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="interactionGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--accent)" stopOpacity={0.25}/>
                    <stop offset="95%" stopColor="var(--accent)" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <XAxis 
                  dataKey="name" 
                  stroke="#52525b" 
                  fontSize={10} 
                  tickLine={false} 
                  axisLine={false}
                  dy={10}
                />
                <Tooltip 
                  contentStyle={{ backgroundColor: "#121215", borderColor: "#27272a", borderRadius: "12px", color: "#ffffff", textAlign: dir === "rtl" ? "right" : "left" }}
                />
                <Area 
                  type="monotone" 
                  dataKey="views" 
                  stroke="var(--primary)" 
                  strokeWidth={2}
                  fill="url(#viewsGrad)" 
                />
                <Area 
                  type="monotone" 
                  dataKey="interaction" 
                  stroke="var(--accent)" 
                  strokeWidth={2}
                  fill="url(#interactionGrad)" 
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* AI smart Insights column */}
        <div className={`rounded-2xl border border-border glass-panel p-6 flex flex-col justify-between h-[420px] ${dir === "rtl" ? "text-right" : "text-left"}`}>
          <div>
            <div className="flex items-center gap-2 mb-4">
              <Sparkles className="w-5 h-5 text-primary pulse-glowing-indicator" />
              <h3 className="font-bold text-white text-base">{t.aiReportTitle}</h3>
            </div>
            
            <div className="space-y-4">
              <div className="p-3.5 rounded-xl bg-primary/5 border border-primary/10">
                <h4 className={`text-xs font-bold text-primary flex items-center gap-1.5 mb-1 ${dir === "rtl" ? "text-right" : "text-left"}`}>
                  <TrendingUp className="w-3.5 h-3.5" /> {t.aiQuestionSuccess}
                </h4>
                <p className="text-xs text-zinc-300 leading-relaxed">
                  {t.aiQuestionSuccessDesc}
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-zinc-900/50 border border-border">
                <h4 className="text-xs font-bold text-zinc-300 mb-1">{t.aiNextRecommendation}</h4>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  {t.aiNextRecommendationDesc}
                </p>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-border/50 flex items-center justify-between">
            <span className="text-[10px] text-zinc-500">{t.aiUpdatedTime}</span>
            <div className="flex gap-1">
              <span className="text-[10px] bg-primary/20 text-primary border border-primary/30 px-2 py-0.5 rounded-full font-bold">Gemini 1.5 Pro</span>
              <span className="text-[10px] bg-accent/20 text-accent border border-accent/30 px-2 py-0.5 rounded-full font-bold">GPT-4o</span>
            </div>
          </div>
        </div>

      </div>

      {/* Recent Posts metrics feed section */}
      <div className={`rounded-2xl border border-border glass-panel p-6 ${dir === "rtl" ? "text-right" : "text-left"}`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-2">
            <Zap className="w-4 h-4 text-primary" />
            <h3 className="font-bold text-white text-base">{language === "ar" ? "سجل وأداء المحتوى الأخير" : "Recent Content History & Performance"}</h3>
          </div>
          
          {/* Quick Platform Filter badges */}
          <div className="flex flex-wrap gap-1.5">
            {["all", "linkedin", "youtube", "instagram"].map((plat) => (
              <button
                key={plat}
                onClick={() => setActivePlatformFilter(plat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  activePlatformFilter === plat 
                    ? "bg-primary text-white" 
                    : "bg-zinc-900 text-zinc-400 hover:text-zinc-200 border border-border"
                }`}
              >
                {plat === "all" ? (language === "ar" ? "الكل" : "All") : plat.charAt(0).toUpperCase() + plat.slice(1)}
              </button>
            ))}
          </div>
        </div>

        {/* Loading Spinner */}
        {loading ? (
          <div className="h-40 flex items-center justify-center text-sm text-zinc-500 gap-2">
            <span className="animate-spin rounded-full h-4 w-4 border border-zinc-500 border-t-transparent"></span>
            {language === "ar" ? "جاري جلب إحصائيات المحتوى الحالية..." : "Loading content metrics..."}
          </div>
        ) : filteredPosts.length === 0 ? (
          <div className="h-40 flex items-center justify-center text-sm text-zinc-500">
            {language === "ar" ? "لا توجد منشورات مسجلة لهذه الفئة حتى الآن." : "No posts recorded in this category yet."}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead>
                <tr className="border-b border-border text-zinc-500 pb-3">
                  <th className={`pb-3 ${dir === "rtl" ? "pr-2 text-right" : "pl-2 text-left"} font-medium`}>{language === "ar" ? "المنشور" : "Post"}</th>
                  <th className={`pb-3 ${dir === "rtl" ? "text-right" : "text-left"} font-medium`}>{language === "ar" ? "المنصة" : "Platform"}</th>
                  <th className={`pb-3 ${dir === "rtl" ? "text-left" : "text-right"} font-medium`}>{language === "ar" ? "المشاهدات" : "Views"}</th>
                  <th className={`pb-3 ${dir === "rtl" ? "text-left" : "text-right"} font-medium`}>{language === "ar" ? "الإعجابات" : "Likes"}</th>
                  <th className={`pb-3 ${dir === "rtl" ? "text-left" : "text-right"} font-medium`}>{language === "ar" ? "التفاعل (%)" : "Engagement (%)"}</th>
                  <th className={`pb-3 ${dir === "rtl" ? "text-left pl-2" : "text-right pr-2"} font-medium`}>{language === "ar" ? "تحليل المشاعر" : "Sentiment"}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/40 text-zinc-300">
                {filteredPosts.map((post) => {
                  const engagement = (((post.likes + post.comments + post.shares) / (post.views || 1)) * 100).toFixed(1);

                  return (
                    <tr key={post.id} className="hover:bg-zinc-900/30 transition-colors">
                      <td className={`py-4 ${dir === "rtl" ? "pr-2 text-right" : "pl-2 text-left"} max-w-xs md:max-w-md`}>
                        <p className="font-bold text-white truncate">{post.title || "Post Title"}</p>
                        <p className="text-zinc-500 text-[10px] truncate mt-0.5">{post.content_snippet}</p>
                      </td>
                      <td className={`py-4 ${dir === "rtl" ? "text-right" : "text-left"}`}>
                        <div className={`flex items-center gap-1.5 ${dir === "rtl" ? "justify-start" : "justify-start"}`}>
                          {renderPlatformIcon(post.platform)}
                          <span className="capitalize">{post.platform}</span>
                        </div>
                      </td>
                      <td className={`py-4 ${dir === "rtl" ? "text-left" : "text-right"} font-mono font-bold text-white`}>{post.views.toLocaleString()}</td>
                      <td className={`py-4 ${dir === "rtl" ? "text-left" : "text-right"} font-mono`}>{post.likes.toLocaleString()}</td>
                      <td className={`py-4 ${dir === "rtl" ? "text-left" : "text-right"} font-mono text-emerald-400`}>%{engagement}</td>
                      <td className={`py-4 ${dir === "rtl" ? "text-left pl-2" : "text-right pr-2"}`}>
                        <span className={`px-2.5 py-0.5 rounded-full text-[9px] font-bold ${
                          post.sentiment === "positive" 
                            ? "bg-emerald-500/10 border border-emerald-500/20 text-emerald-400" 
                            : "bg-zinc-800 border border-zinc-700 text-zinc-400"
                        }`}>
                          {post.sentiment === "positive" ? (language === "ar" ? "إيجابي" : "Positive") : (language === "ar" ? "حيادي" : "Neutral")}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </motion.div>
  );
}

