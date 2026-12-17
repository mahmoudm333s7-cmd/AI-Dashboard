"use client";

import React, { useCallback, useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Activity, AlertTriangle, Mail, RefreshCw, Sparkles, Zap } from "lucide-react";
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis } from "recharts";

import { Linkedin, Youtube, Instagram } from "@/components/BrandIcons";
import DashboardKPIs from "@/components/DashboardKPIs";
import { ApiError, type PostMetric } from "@/lib/api";
import { loadMetrics } from "@/lib/data";
import { useLanguage } from "@/lib/LanguageContext";
import { weekdaySeries } from "@/lib/metrics";

export default function DashboardPage() {
  const [metrics, setMetrics] = useState<PostMetric[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activePlatformFilter, setActivePlatformFilter] = useState("all");
  const { t, dir, language } = useLanguage();

  const fetchMetrics = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data } = await loadMetrics();
      setMetrics(data);
    } catch (err) {
      setMetrics(null);
      setError(
        err instanceof ApiError
          ? err.message
          : language === "ar"
            ? "تعذر تحميل البيانات."
            : "Could not load the data.",
      );
    } finally {
      setLoading(false);
    }
  }, [language]);

  useEffect(() => {
    void fetchMetrics();
  }, [fetchMetrics]);

  const posts = metrics ?? [];
  const filteredPosts = posts.filter((m) =>
    activePlatformFilter === "all" ? true : m.platform === activePlatformFilter,
  );
  const chartData = weekdaySeries(posts, language);

  const renderPlatformIcon = (platform: string) => {
    switch (platform.toLowerCase()) {
      case "linkedin":
        return <Linkedin className="w-4 h-4 text-sky-400" />;
      case "youtube":
        return <Youtube className="w-4 h-4 text-red-500" />;
      case "instagram":
        return <Instagram className="w-4 h-4 text-pink-400" />;
      default:
        return <Mail className="w-4 h-4 text-zinc-400" />;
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
      <div
        className={`flex flex-col md:flex-row md:items-center justify-between gap-4 ${
          dir === "rtl" ? "text-right" : "text-left"
        }`}
      >
        <div>
          <h1 className="text-3xl font-extrabold text-white tracking-tight">{t.overviewTitle}</h1>
          <p className="text-sm text-zinc-400 mt-1">{t.overviewSubtitle}</p>
        </div>
        <button
          onClick={() => void fetchMetrics()}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-zinc-900 border border-border hover:border-zinc-800 text-zinc-300 hover:text-white text-xs font-semibold transition-all self-start md:self-auto cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          {t.refreshBtn}
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-5 flex items-start gap-3"
        >
          <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-1">
            <p className="text-sm font-bold text-rose-300">{t.errorTitle}</p>
            <p className="text-xs text-rose-200/80 leading-relaxed">{error}</p>
            <button
              onClick={() => void fetchMetrics()}
              className="mt-2 px-3 py-1.5 rounded-lg bg-rose-500/20 border border-rose-500/30 text-[11px] font-bold text-rose-200 hover:bg-rose-500/30 transition-colors cursor-pointer"
            >
              {t.errorRetry}
            </button>
          </div>
        </div>
      )}

      <DashboardKPIs posts={metrics} loading={loading} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div
          className={`rounded-2xl border border-border glass-panel p-6 lg:col-span-2 flex flex-col justify-between min-h-[320px] lg:h-[420px] ${
            dir === "rtl" ? "text-right" : "text-left"
          }`}
        >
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
                <span className="w-2.5 h-2.5 rounded-sm bg-accent block"></span>{" "}
                {t.chartInteraction}
              </span>
            </div>
          </div>

          <div className="flex-1 min-h-0">
            {chartData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-center text-xs text-zinc-500 px-8">
                {t.chartEmpty}
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id="viewsGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="var(--primary)" stopOpacity={0.25} />
                      <stop offset="95%" stopColor="var(--primary)" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="interactionGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="var(--accent)" stopOpacity={0.25} />
                      <stop offset="95%" stopColor="var(--accent)" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <XAxis
                    dataKey="label"
                    stroke="#52525b"
                    fontSize={10}
                    tickLine={false}
                    axisLine={false}
                    dy={10}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#121215",
                      borderColor: "#27272a",
                      borderRadius: "12px",
                      color: "#ffffff",
                      textAlign: dir === "rtl" ? "right" : "left",
                    }}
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
            )}
          </div>
        </div>

        <div
          className={`rounded-2xl border border-border glass-panel p-6 flex flex-col justify-between min-h-[320px] lg:h-[420px] ${
            dir === "rtl" ? "text-right" : "text-left"
          }`}
        >
          <div>
            <div className="flex items-center gap-2 mb-4">
              <Sparkles className="w-5 h-5 text-primary pulse-glowing-indicator" />
              <h3 className="font-bold text-white text-base">{t.aiReportTitle}</h3>
            </div>
            <p className="text-xs font-bold text-zinc-300">{t.aiEmptyTitle}</p>
            <p className="text-xs text-zinc-500 leading-relaxed mt-1">{t.aiEmptyBody}</p>
          </div>
          <div className="pt-4 border-t border-border/50">
            <span className="text-[10px] text-zinc-600">{t.aiUpdatedTime}</span>
          </div>
        </div>
      </div>

      <div
        className={`rounded-2xl border border-border glass-panel p-6 ${
          dir === "rtl" ? "text-right" : "text-left"
        }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-2">
            <Zap className="w-4 h-4 text-primary" />
            <h3 className="font-bold text-white text-base">{t.recentContentTitle}</h3>
          </div>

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
                {plat === "all" ? t.filterAll : plat.charAt(0).toUpperCase() + plat.slice(1)}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="h-40 flex items-center justify-center text-sm text-zinc-500 gap-2">
            <span className="animate-spin rounded-full h-4 w-4 border border-zinc-500 border-t-transparent"></span>
            {t.loadingContent}
          </div>
        ) : filteredPosts.length === 0 ? (
          <div className="h-40 flex items-center justify-center text-sm text-zinc-500 text-center px-6">
            {t.noPostsYet}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead>
                <tr className="border-b border-border text-zinc-500 pb-3">
                  <th
                    className={`pb-3 ${dir === "rtl" ? "pr-2 text-right" : "pl-2 text-left"} font-medium`}
                  >
                    {t.tablePost}
                  </th>
                  <th className={`pb-3 ${dir === "rtl" ? "text-right" : "text-left"} font-medium`}>
                    {t.tablePlatform}
                  </th>
                  <th className={`pb-3 ${dir === "rtl" ? "text-left" : "text-right"} font-medium`}>
                    {t.tableViews}
                  </th>
                  <th className={`pb-3 ${dir === "rtl" ? "text-left" : "text-right"} font-medium`}>
                    {t.tableLikes}
                  </th>
                  <th className={`pb-3 ${dir === "rtl" ? "text-left" : "text-right"} font-medium`}>
                    {t.tableEngagement}
                  </th>
                  <th
                    className={`pb-3 ${dir === "rtl" ? "text-left pl-2" : "text-right pr-2"} font-medium`}
                  >
                    {t.tableSentiment}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/40 text-zinc-300">
                {filteredPosts.map((post) => {
                  const engagement =
                    post.views > 0
                      ? `${(((post.likes + post.comments + post.shares) / post.views) * 100).toFixed(1)}%`
                      : "—";

                  return (
                    <tr key={post.id} className="hover:bg-zinc-900/30 transition-colors">
                      <td
                        className={`py-4 ${dir === "rtl" ? "pr-2 text-right" : "pl-2 text-left"} max-w-xs md:max-w-md`}
                      >
                        <p className="font-bold text-white truncate">{post.title || "—"}</p>
                        <p className="text-zinc-500 text-[10px] truncate mt-0.5">
                          {post.content_snippet}
                        </p>
                      </td>
                      <td className={`py-4 ${dir === "rtl" ? "text-right" : "text-left"}`}>
                        <div className="flex items-center gap-1.5 justify-start">
                          {renderPlatformIcon(post.platform)}
                          <span className="capitalize">{post.platform}</span>
                        </div>
                      </td>
                      <td
                        className={`py-4 ${dir === "rtl" ? "text-left" : "text-right"} font-mono font-bold text-white tabular-nums`}
                      >
                        {post.views.toLocaleString("en-US")}
                      </td>
                      <td
                        className={`py-4 ${dir === "rtl" ? "text-left" : "text-right"} font-mono tabular-nums`}
                      >
                        {post.likes.toLocaleString("en-US")}
                      </td>
                      <td
                        className={`py-4 ${dir === "rtl" ? "text-left" : "text-right"} font-mono text-emerald-400 tabular-nums`}
                      >
                        {engagement}
                      </td>
                      <td
                        className={`py-4 ${dir === "rtl" ? "text-left pl-2" : "text-right pr-2"}`}
                      >
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[9px] font-bold ${
                            post.sentiment === "positive"
                              ? "bg-emerald-500/10 border border-emerald-500/20 text-emerald-400"
                              : "bg-zinc-800 border border-zinc-700 text-zinc-400"
                          }`}
                        >
                          {post.sentiment === "positive" ? t.sentimentPositive : t.sentimentOther}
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
