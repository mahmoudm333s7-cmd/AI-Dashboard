"use client";

import React, { useCallback, useEffect, useState } from "react";
import { motion } from "framer-motion";
import { AlertTriangle, BarChart3, Sparkles } from "lucide-react";

import { Linkedin, Youtube, Instagram, Facebook } from "@/components/BrandIcons";
import { ApiError, type AnalyticsInsight } from "@/lib/api";
import { loadInsight, type DataSource } from "@/lib/data";
import { useLanguage } from "@/lib/LanguageContext";

const PLATFORMS = ["youtube", "linkedin", "instagram", "facebook"] as const;
type Platform = (typeof PLATFORMS)[number];

export default function AnalyticsPage() {
  const [platform, setPlatform] = useState<Platform>("youtube");
  const [insight, setInsight] = useState<AnalyticsInsight | null>(null);
  const [source, setSource] = useState<DataSource>("live");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { t, dir, language } = useLanguage();

  const fetchInsights = useCallback(async () => {
    setLoading(true);
    setError(null);
    setInsight(null);
    try {
      const loaded = await loadInsight(platform);
      setInsight(loaded.data);
      setSource(loaded.source);
    } catch (err) {
      // 404 means "no data collected for this platform yet" -> empty state.
      // Anything else is a real failure the user has to see.
      if (err instanceof ApiError && err.status === 404) {
        setInsight(null);
      } else {
        setError(err instanceof ApiError ? err.message : t.errorTitle);
      }
    } finally {
      setLoading(false);
    }
  }, [platform, t.errorTitle]);

  useEffect(() => {
    void fetchInsights();
  }, [fetchInsights]);

  const renderPlatformIcon = (plat: Platform) => {
    switch (plat) {
      case "youtube":
        return <Youtube className="w-5 h-5" />;
      case "linkedin":
        return <Linkedin className="w-5 h-5" />;
      case "instagram":
        return <Instagram className="w-5 h-5" />;
      default:
        return <Facebook className="w-5 h-5" />;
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
          <h1 className="text-3xl font-extrabold text-white tracking-tight">{t.analyticsTitle}</h1>
          <p className="text-sm text-zinc-400 mt-1">{t.analyticsSubtitle}</p>
        </div>

        <div className="flex gap-1.5 p-1 rounded-xl bg-zinc-900 border border-border h-fit">
          {PLATFORMS.map((plat) => {
            const isAvailable = plat === "youtube";
            const isActive = platform === plat;
            return (
              <button
                key={plat}
                onClick={() => isAvailable && setPlatform(plat)}
                disabled={!isAvailable}
                title={isAvailable ? plat : t.comingSoonReason}
                className={`flex items-center gap-2 whitespace-nowrap px-4 py-2 rounded-lg text-xs font-bold transition-all capitalize ${
                  isActive && isAvailable ? "bg-primary text-white" : "text-zinc-500"
                } ${isAvailable ? "cursor-pointer hover:text-zinc-200" : "cursor-not-allowed opacity-60"}`}
              >
                {renderPlatformIcon(plat)}
                <span className="hidden sm:inline">{plat}</span>
                {!isAvailable && (
                  <span className="hidden text-[9px] uppercase sm:inline">{t.comingSoon}</span>
                )}
              </button>
            );
          })}
        </div>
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
              onClick={() => void fetchInsights()}
              className="mt-2 px-3 py-1.5 rounded-lg bg-rose-500/20 border border-rose-500/30 text-[11px] font-bold text-rose-200 hover:bg-rose-500/30 transition-colors cursor-pointer"
            >
              {t.errorRetry}
            </button>
          </div>
        </div>
      )}

      {loading ? (
        <div className="rounded-2xl border border-border glass-panel p-6 space-y-3 h-64">
          <div className="h-4 w-1/3 rounded bg-zinc-800 animate-pulse" />
          <div className="h-4 w-2/3 rounded bg-zinc-800 animate-pulse" />
          <div className="h-4 w-1/2 rounded bg-zinc-800 animate-pulse" />
        </div>
      ) : !insight ? (
        <div className="rounded-2xl border border-border glass-panel p-10 flex flex-col items-center justify-center text-center gap-3 min-h-[320px]">
          <BarChart3 className="w-10 h-10 text-zinc-600" aria-hidden="true" />
          <h3 className="font-bold text-white text-base">{t.analyticsEmptyTitle}</h3>
          <p className="text-xs text-zinc-500 leading-relaxed max-w-md">{t.analyticsEmptyBody}</p>
        </div>
      ) : (
        <div className="rounded-2xl border border-border glass-panel p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-primary" aria-hidden="true" />
              <h3 className="font-bold text-white text-base">{t.insightTitle}</h3>
            </div>
            {source === "demo" && (
              <span className="text-[10px] bg-amber-500/15 text-amber-300 border border-amber-500/30 px-2 py-0.5 rounded-full font-bold">
                {t.demoBadge}
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1">
              <h4 className="text-xs font-bold text-emerald-400">{t.insightStrength}</h4>
              <p className="text-xs text-zinc-300 leading-relaxed">{insight.why_successful}</p>
            </div>
            <div className="space-y-1">
              <h4 className="text-xs font-bold text-rose-400">{t.insightWeakness}</h4>
              <p className="text-xs text-zinc-300 leading-relaxed">{insight.why_failed}</p>
            </div>
          </div>

          <div className="pt-4 border-t border-border/50 space-y-1">
            <h4 className="text-xs font-bold text-primary">{t.insightNext}</h4>
            <p className="text-xs text-zinc-300 leading-relaxed">{insight.what_to_publish_next}</p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-border/50 text-xs">
            <div className="flex items-center gap-1.5">
              <span className="text-zinc-500">{t.insightHashtags}</span>
              <div className="flex gap-1">
                {insight.suggested_hashtags.map((tag, idx) => (
                  <span
                    key={`${tag}-${idx}`}
                    className="bg-zinc-800 text-zinc-300 border border-zinc-700 px-2 py-0.5 rounded text-[10px]"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            </div>
            <div className="flex items-center gap-1">
              <span className="text-zinc-500">{t.insightBestTime}</span>
              <span className="font-bold text-white text-[11px]">
                {insight.optimal_posting_time}
              </span>
            </div>
          </div>

          <p className="text-[10px] text-zinc-600 leading-relaxed">
            {language === "ar"
              ? "النص أعلاه مأخوذ من واجهة التحليلات، ويُعرض فقط عندما توجد بيانات محسوبة."
              : "The text above comes from the analytics API and is shown only when computed data exists."}
          </p>
        </div>
      )}
    </motion.div>
  );
}
