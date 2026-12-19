"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { AlertTriangle, BarChart3, Sparkles, RefreshCw, Link2 } from "lucide-react";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { Linkedin, Youtube, Instagram, Facebook } from "@/components/BrandIcons";
import {
  ApiError,
  getYouTubeGrowth,
  getYouTubeTopVideos,
  getYouTubeVideoStatistics,
  getYouTubeAnalyticsCapabilities,
  getSavedYouTubeAIInsight,
  generateYouTubeAIInsight,
  listYouTubeOAuthConnections,
  syncYouTubeAnalytics,
  type AnalyticsInsight,
  type YouTubeGrowthResponse,
  type YouTubeOAuthConnection,
  type YouTubeTopVideo,
  type YouTubeVideoStatistics,
  type YouTubeAIInsightRecord,
} from "@/lib/api";
import { loadInsight, type DataSource } from "@/lib/data";
import { useLanguage } from "@/lib/LanguageContext";

const PLATFORMS = ["youtube", "linkedin", "instagram", "facebook"] as const;

function youtubeReportDate(daysAgo = 0): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Los_Angeles", year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(new Date());
  const year = Number(parts.find((part) => part.type === "year")?.value);
  const month = Number(parts.find((part) => part.type === "month")?.value);
  const day = Number(parts.find((part) => part.type === "day")?.value);
  const reportDate = new Date(Date.UTC(year, month - 1, day));
  reportDate.setUTCDate(reportDate.getUTCDate() - daysAgo);
  return reportDate.toISOString().slice(0, 10);
}

function shiftReportDate(value: string, days: number): string {
  const reportDate = new Date(`${value}T12:00:00Z`);
  reportDate.setUTCDate(reportDate.getUTCDate() + days);
  return reportDate.toISOString().slice(0, 10);
}

function defaultStartForChannel(channelCreatedAt: string | null, endDate: string): string {
  const boundedStart = shiftReportDate(endDate, -364);
  const createdDate = channelCreatedAt?.slice(0, 10);
  if (createdDate && createdDate > endDate) return endDate;
  return createdDate && createdDate > boundedStart ? createdDate : boundedStart;
}
type Platform = (typeof PLATFORMS)[number];

export default function AnalyticsPage() {
  const [platform, setPlatform] = useState<Platform>("youtube");
  const [insight, setInsight] = useState<AnalyticsInsight | null>(null);
  const [source, setSource] = useState<DataSource>("live");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [youtubeConnections, setYoutubeConnections] = useState<YouTubeOAuthConnection[]>([]);
  const [selectedConnectionId, setSelectedConnectionId] = useState<number | null>(null);
  const [growth, setGrowth] = useState<YouTubeGrowthResponse | null>(null);
  const [topVideos, setTopVideos] = useState<YouTubeTopVideo[]>([]);
  const [videoStatistics, setVideoStatistics] = useState<YouTubeVideoStatistics | null>(null);
  const [derivedMetricsApproved, setDerivedMetricsApproved] = useState(false);
  const [aiInsight, setAiInsight] = useState<YouTubeAIInsightRecord | null>(null);
  const [generatingAiInsight, setGeneratingAiInsight] = useState(false);
  const [aiInsightError, setAiInsightError] = useState<string | null>(null);
  const [ownerLoading, setOwnerLoading] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [ownerError, setOwnerError] = useState<string | null>(null);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);
  const initialEndDate = useMemo(() => youtubeReportDate(3), []);
  const latestAllowedEnd = useMemo(() => youtubeReportDate(1), []);
  const initialStart = useMemo(() => shiftReportDate(initialEndDate, -89), [initialEndDate]);
  const [startDate, setStartDate] = useState(initialStart);
  const [endDate, setEndDate] = useState(initialEndDate);
  const { t, dir, language } = useLanguage();
  const isArabic = language === "ar";

  useEffect(() => {
    let cancelled = false;
    getYouTubeAnalyticsCapabilities()
      .then((capabilities) => { if (!cancelled) setDerivedMetricsApproved(capabilities.derived_metrics_approved); })
      .catch(() => { if (!cancelled) setDerivedMetricsApproved(false); });
    return () => { cancelled = true; };
  }, []);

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

  useEffect(() => {
    let cancelled = false;
    listYouTubeOAuthConnections()
      .then((items) => {
        if (!cancelled) {
          setYoutubeConnections(items);
          if (items.length > 0) {
            setSelectedConnectionId((current) => current ?? items[0].id);
            setStartDate(defaultStartForChannel(items[0].channel_created_at, initialEndDate));
          }
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setOwnerError(err instanceof ApiError ? err.message : t.errorTitle);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [t.errorTitle]);

  const loadOwnerAnalytics = useCallback(async () => {
    if (selectedConnectionId === null || !startDate || !endDate) return;
    setOwnerLoading(true);
    setOwnerError(null);
    try {
      const [growthResult, videoResult] = await Promise.all([
        getYouTubeGrowth(selectedConnectionId, startDate, endDate),
        getYouTubeTopVideos(selectedConnectionId, startDate, endDate),
      ]);
      setGrowth(growthResult);
      setTopVideos(videoResult.videos);
      if (derivedMetricsApproved) {
        const savedInsightRequest = getSavedYouTubeAIInsight(selectedConnectionId, startDate, endDate)
          .catch((err) => {
            if (err instanceof ApiError && err.status === 404) return null;
            throw err;
          });
        const [statisticsResult, savedInsight] = await Promise.all([
          getYouTubeVideoStatistics(selectedConnectionId, startDate, endDate),
          savedInsightRequest,
        ]);
        setVideoStatistics(statisticsResult);
        setAiInsight(savedInsight);
      } else {
        setVideoStatistics(null);
        setAiInsight(null);
      }
    } catch (err) {
      setOwnerError(err instanceof ApiError ? err.message : t.errorTitle);
      setGrowth(null);
      setTopVideos([]);
      setVideoStatistics(null);
      setAiInsight(null);
    } finally {
      setOwnerLoading(false);
    }
  }, [selectedConnectionId, startDate, endDate, t.errorTitle, derivedMetricsApproved]);

  useEffect(() => {
    void loadOwnerAnalytics();
  }, [loadOwnerAnalytics]);

  const runOwnerSync = async () => {
    if (selectedConnectionId === null) return;
    setSyncing(true);
    setOwnerError(null);
    setSyncNotice(null);
    try {
      const result = await syncYouTubeAnalytics(selectedConnectionId, startDate, endDate);
      setSyncNotice(
        isArabic
          ? `اكتملت المزامنة: ${result.daily_rows_upserted} يومًا و${result.video_rows_upserted} فيديو.`
          : `Sync complete: ${result.daily_rows_upserted} daily rows and ${result.video_rows_upserted} videos.`,
      );
      await loadOwnerAnalytics();
    } catch (err) {
      setOwnerError(err instanceof ApiError ? err.message : t.errorTitle);
    } finally {
      setSyncing(false);
    }
  };

  const generateAiInsight = async () => {
    if (selectedConnectionId === null || !derivedMetricsApproved) return;
    setGeneratingAiInsight(true);
    setAiInsightError(null);
    try {
      const result = await generateYouTubeAIInsight(selectedConnectionId, startDate, endDate);
      setAiInsight(result);
    } catch (err) {
      setAiInsightError(err instanceof ApiError ? err.message : t.errorTitle);
    } finally {
      setGeneratingAiInsight(false);
    }
  };

  const selectedChannel = youtubeConnections.find((item) => item.id === selectedConnectionId);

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
          <p className="mt-2 inline-flex items-center gap-2 text-[10px] text-slate-500"><Youtube className="h-3.5 w-3.5 text-red-500" /> YouTube Analytics API · {isArabic ? "مصدر البيانات" : "Data source"}</p>
          <p className="mt-2 text-[10px] text-slate-500">{isArabic ? "تواريخ تقارير YouTube Analytics بتوقيت المحيط الهادئ (PT) كما يحددها مزود البيانات؛ أوقات التحديث حسب جهازك. قد تتأخر معالجة التحليلات عادةً 48–72 ساعة، لذلك قد يكون أحدث تقرير مكتمل أقدم من اليوم." : "YouTube Analytics report dates use provider-defined Pacific Time (PT); refresh timestamps use your device timezone. Analytics processing typically lags 48–72 hours, so the latest complete report may be behind today."}</p>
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

      <section className="rounded-2xl border border-border glass-panel p-5 md:p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-lg font-extrabold text-white">
              {isArabic ? "تحليلات القناة المرتبطة" : "Connected channel analytics"}
            </h2>
            <p className="text-xs text-zinc-400">
              {isArabic
                ? "بيانات خاصة جلبت بعد موافقة مالك القناة عبر Google OAuth."
                : "Private channel reports fetched only after owner consent through Google OAuth."}
            </p>
          </div>
          {youtubeConnections.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label={isArabic ? "اختر القناة" : "Select channel"}
                value={selectedConnectionId ?? ""}
                onChange={(event) => {
                  const nextId = Number(event.target.value);
                  setSelectedConnectionId(nextId);
                  const nextChannel = youtubeConnections.find((item) => item.id === nextId);
                  setStartDate(defaultStartForChannel(nextChannel?.channel_created_at ?? null, endDate));
                }}
                className="rounded-lg border border-border bg-zinc-950 px-3 py-2 text-xs text-white"
              >
                {youtubeConnections.map((channel) => (
                  <option key={channel.id} value={channel.id}>
                    {channel.account_name ?? channel.external_account_id}
                  </option>
                ))}
              </select>
              <input
                aria-label={isArabic ? "من تاريخ" : "Start date"}
                type="date"
                value={startDate}
                max={endDate}
                onChange={(event) => setStartDate(event.target.value)}
                className="rounded-lg border border-border bg-zinc-950 px-2 py-2 text-xs text-white"
              />
              <input
                aria-label={isArabic ? "إلى تاريخ" : "End date"}
                type="date"
                value={endDate}
                min={startDate}
                max={latestAllowedEnd}
                onChange={(event) => setEndDate(event.target.value)}
                className="rounded-lg border border-border bg-zinc-950 px-2 py-2 text-xs text-white"
              />
              <button
                type="button"
                onClick={runOwnerSync}
                disabled={syncing || ownerLoading || !selectedConnectionId}
                className="inline-flex items-center gap-2 rounded-lg bg-primary px-3 py-2 text-xs font-bold text-white hover:opacity-90 disabled:opacity-50"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${syncing ? "animate-spin" : ""}`} />
                {syncing
                  ? (isArabic ? "جارٍ التحديث..." : "Syncing…")
                  : (isArabic ? "مزامنة البيانات" : "Sync data")}
              </button>
            </div>
          )}
        </div>

        {!youtubeConnections.length ? (
          <div className="space-y-3">
            {ownerError && <p role="alert" className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-200">{ownerError}</p>}
            <div className="rounded-xl border border-dashed border-zinc-700 bg-zinc-950/40 p-8 text-center space-y-3">
            <Link2 className="mx-auto h-8 w-8 text-zinc-500" />
            <p className="text-sm font-bold text-white">
              {isArabic ? "لا توجد قناة مرتبطة بعد" : "No YouTube channel connected yet"}
            </p>
            <p className="text-xs text-zinc-400">
              {isArabic
                ? "اربط قناتك أولًا حتى نتمكن من طلب تقارير التحليلات التي سمحت بها."
                : "Connect your channel first so we can request the analytics reports you authorized."}
            </p>
            <Link href="/integrations" className="inline-flex rounded-lg bg-primary px-4 py-2 text-xs font-bold text-white">
              {isArabic ? "الانتقال إلى ربط الحسابات" : "Go to account connections"}
            </Link>
            </div>
          </div>
        ) : (
          <>
            {selectedChannel?.status === "limited_session" && (
              <p className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200">
                {isArabic
                  ? "هذا الاتصال لا يحتوي على Refresh Token؛ قد تحتاج إلى إعادة ربطه بعد انتهاء الجلسة الحالية."
                  : "This connection has no refresh token; reconnect may be required after the current access token expires."}
              </p>
            )}
            {ownerError && (
              <p role="alert" className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-200">
                {ownerError}
              </p>
            )}
            {syncNotice && (
              <p role="status" className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-200">
                {syncNotice}
              </p>
            )}
            {ownerLoading ? (
              <div className="h-56 rounded-xl bg-zinc-950/50 animate-pulse" />
            ) : !growth || growth.daily.length === 0 ? (
              <div className="rounded-xl border border-dashed border-zinc-700 bg-zinc-950/40 p-8 text-center space-y-2">
                <BarChart3 className="mx-auto h-8 w-8 text-zinc-500" />
                <p className="text-sm font-bold text-white">
                  {isArabic ? "لا توجد نقاط تاريخية محفوظة لهذه الفترة" : "No historical points stored for this period"}
                </p>
                <p className="text-xs text-zinc-400">
                  {isArabic ? "اضغط مزامنة البيانات لجلب التقارير المتاحة من YouTube Analytics." : "Select Sync data to fetch available reports from YouTube Analytics."}
                </p>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                  <div className="rounded-xl border border-border bg-zinc-950/40 p-4 space-y-3">
                    <h3 className="text-sm font-bold text-white">{isArabic ? "المشاهدات اليومية" : "Daily views"}</h3>
                    <div className="h-64">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={growth.daily}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                          <XAxis dataKey="date" tick={{ fill: "#a1a1aa", fontSize: 10 }} minTickGap={28} />
                          <YAxis tick={{ fill: "#a1a1aa", fontSize: 10 }} />
                          <Tooltip contentStyle={{ background: "#09090b", border: "1px solid #3f3f46", borderRadius: 10 }} />
                          <Line type="monotone" dataKey="views" stroke="#00d4ff" strokeWidth={2} dot={false} connectNulls={false} />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                  <div className="rounded-xl border border-border bg-zinc-950/40 p-4 space-y-3">
                    <h3 className="text-sm font-bold text-white">{isArabic ? "المشتركون المكتسبون والمفقودون يوميًا" : "Daily subscribers gained and lost"}</h3>
                    <div className="h-64">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={growth.daily}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                          <XAxis dataKey="date" tick={{ fill: "#a1a1aa", fontSize: 10 }} minTickGap={28} />
                          <YAxis tick={{ fill: "#a1a1aa", fontSize: 10 }} />
                          <Tooltip contentStyle={{ background: "#09090b", border: "1px solid #3f3f46", borderRadius: 10 }} />
                          <Line type="monotone" dataKey="subscribers_gained" name={isArabic ? "مكتسبون" : "Gained"} stroke="#3B82F6" strokeWidth={2} dot={false} connectNulls={false} />
                          <Line type="monotone" dataKey="subscribers_lost" name={isArabic ? "مفقودون" : "Lost"} stroke="#F59E0B" strokeWidth={2} dot={false} connectNulls={false} />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                    <p className="text-[10px] text-zinc-500">
                      {isArabic
                        ? "هذه قيم يومية خام كما وردت من YouTube Analytics، وليست صافي تغير أو إجماليًا محسوبًا."
                        : "These are raw daily values returned by YouTube Analytics, not a calculated net change or total."}
                    </p>
                  </div>
                </div>

                {derivedMetricsApproved && videoStatistics && videoStatistics.sample_size > 0 && (
                  <div className="space-y-3">
                    <div>
                      <h3 className="text-sm font-bold text-white">{isArabic ? "الملخص الإحصائي للفيديوهات" : "Video sample statistics"}</h3>
                      <p className="text-[10px] text-zinc-500 mt-1">{videoStatistics.sample_scope}</p>
                    </div>
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                      {[
                        { label: isArabic ? "متوسط المشاهدات" : "Average views", value: videoStatistics.views.average, suffix: "" },
                        { label: isArabic ? "وسيط المشاهدات" : "Median views", value: videoStatistics.views.median, suffix: "" },
                        { label: isArabic ? "الانحراف المعياري" : "Standard deviation", value: videoStatistics.views.standard_deviation, suffix: "" },
                        { label: isArabic ? "متوسط التفاعل العام" : "Public engagement avg.", value: videoStatistics.public_engagement_rate.average, suffix: "%" },
                      ].map((item) => (
                        <div key={item.label} className="rounded-xl border border-border bg-zinc-950/40 p-4">
                          <p className="text-[10px] text-zinc-500">{item.label}</p>
                          <p className="text-lg font-extrabold text-white mt-1">
                            {item.value === null ? "—" : `${item.value.toLocaleString(undefined, { maximumFractionDigits: 2 })}${item.suffix ?? ""}`}
                          </p>
                        </div>
                      ))}
                    </div>
                    <p className="text-[10px] text-zinc-500">{videoStatistics.note}</p>
                  </div>
                )}

                {derivedMetricsApproved && <div className="space-y-3">
                  <h3 className="text-sm font-bold text-white">{isArabic ? "ملخص النمو الشهري" : "Monthly growth summary"}</h3>
                  <div className="overflow-x-auto rounded-xl border border-border">
                    <table className="w-full text-xs text-left">
                      <thead className="bg-zinc-900 text-zinc-400">
                        <tr>
                          <th className="p-3">{isArabic ? "الشهر" : "Month"}</th>
                          <th className="p-3">{isArabic ? "المشاهدات" : "Views"}</th>
                          <th className="p-3">{isArabic ? "مشتركون جدد" : "Gained"}</th>
                          <th className="p-3">{isArabic ? "مشتركون مفقودون" : "Lost"}</th>
                          <th className="p-3">{isArabic ? "الصافي" : "Net"}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {growth.monthly.map((month) => (
                          <tr key={month.month} className="border-t border-border/60 text-zinc-300">
                            <td className="p-3 font-semibold">{month.month}</td>
                            <td className="p-3">{month.views?.toLocaleString() ?? "—"}</td>
                            <td className="p-3">{month.subscribers_gained?.toLocaleString() ?? "—"}</td>
                            <td className="p-3">{month.subscribers_lost?.toLocaleString() ?? "—"}</td>
                            <td className="p-3">{month.net_subscribers?.toLocaleString() ?? "—"}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>}
              </>
            )}

            {derivedMetricsApproved ? <div className="rounded-xl border border-primary/25 bg-primary/5 p-4 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-white">{isArabic ? "رؤى الذكاء الاصطناعي" : "AI insights"}</h3>
                  <p className="text-[10px] text-zinc-400 mt-1">
                    {isArabic
                      ? "اختياري — لا يتم إرسال أي بيانات إلى مزود AI إلا عند ضغطك على الزر."
                      : "Optional — no data is sent to an AI provider unless you press the button."}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={generateAiInsight}
                  disabled={generatingAiInsight || ownerLoading}
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-primary/40 bg-primary/10 px-3 py-2 text-xs font-bold text-primary hover:bg-primary/20 disabled:opacity-50"
                >
                  <Sparkles className={`h-3.5 w-3.5 ${generatingAiInsight ? "animate-pulse" : ""}`} />
                  {generatingAiInsight
                    ? (isArabic ? "جارٍ التحليل..." : "Generating…")
                    : (isArabic ? "إنشاء تحليل AI" : "Generate AI insight")}
                </button>
              </div>
              <p className="text-[10px] text-amber-300/80">
                {isArabic
                  ? "قد يستهلك هذا الطلب حصة Gemini أو يترتب عليه تكلفة. الحد الحالي 3 طلبات لكل مستخدم خلال 24 ساعة."
                  : "This may use Gemini quota or incur cost. Current limit: 3 requests per user per 24 hours."}
              </p>
              {aiInsightError && (
                <p role="alert" className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-200">{aiInsightError}</p>
              )}
              {aiInsight && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-t border-border/60 pt-4">
                  <div className="space-y-1">
                    <h4 className="text-xs font-bold text-emerald-400">{t.insightStrength}</h4>
                    <p className="text-xs text-zinc-300 leading-relaxed">{aiInsight.insight.why_successful}</p>
                  </div>
                  <div className="space-y-1">
                    <h4 className="text-xs font-bold text-rose-400">{t.insightWeakness}</h4>
                    <p className="text-xs text-zinc-300 leading-relaxed">{aiInsight.insight.why_failed}</p>
                  </div>
                  <div className="space-y-1">
                    <h4 className="text-xs font-bold text-primary">{t.insightNext}</h4>
                    <p className="text-xs text-zinc-300 leading-relaxed">{aiInsight.insight.what_to_publish_next}</p>
                  </div>
                  <div className="space-y-1">
                    <h4 className="text-xs font-bold text-zinc-400">{t.insightBestTime}</h4>
                    <p className="text-xs text-zinc-300 leading-relaxed">{aiInsight.insight.optimal_posting_time}</p>
                  </div>
                  <p className="md:col-span-2 text-[10px] text-zinc-500">
                    {isArabic ? "تم توليد هذا الملخص بناءً على البيانات المحفوظة للفترة المحددة." : "Generated from stored metrics for the selected date range."}
                    {" · "}{new Date(aiInsight.generated_at).toLocaleString()}
                  </p>
                </div>
              )}
            </div> : <div className="rounded-xl border border-amber-500/25 bg-amber-500/5 p-4 space-y-2">
              <h3 className="text-sm font-bold text-amber-200">{isArabic ? "التحليلات المشتقة ورؤى AI متوقفة مؤقتًا" : "Derived analytics and AI insights are paused"}</h3>
              <p className="text-xs leading-6 text-slate-400">{isArabic ? "سيتم تفعيل التجميعات والمؤشرات المشتقة ورؤى AI بعد قبول متطلبات YouTube الخاصة بتحليلات واشتقاق المقاييس لهذا المشروع. حتى ذلك الحين نعرض بيانات YouTube الخام فقط." : "Aggregations, custom statistics, and AI insights will be enabled only after this API project accepts YouTube's analytics and derived-metrics policy amendment. Until then, NextTake displays raw YouTube metrics only."}</p>
              <a href="https://developers.google.com/youtube/terms/derived-metrics-policy" target="_blank" rel="noreferrer" className="text-xs font-semibold text-blue-400 underline">{isArabic ? "مراجعة سياسة YouTube للمقاييس المشتقة" : "Review YouTube derived-metrics policy"}</a>
            </div>}

            <div className="space-y-3">
              <h3 className="text-sm font-bold text-white">{isArabic ? "أكثر الفيديوهات مشاهدة في الفترة المحددة" : "Top videos in the selected period"}</h3>
              {topVideos.length === 0 ? (
                <p className="text-xs text-zinc-500">{isArabic ? "لا توجد نتائج فيديوهات محفوظة لهذه الفترة." : "No video ranking has been stored for this period."}</p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {topVideos.map((video) => (
                    <a key={video.video_id} href={`https://www.youtube.com/watch?v=${video.video_id}`} target="_blank" rel="noreferrer"
                      className="flex items-center gap-3 rounded-xl border border-border bg-zinc-950/40 p-3 hover:border-primary/40 transition-colors">
                      {video.thumbnail_url ? (
                        <img src={video.thumbnail_url} alt="" className="h-14 w-24 rounded-lg object-cover" />
                      ) : (
                        <div className="h-14 w-24 rounded-lg bg-zinc-800 flex items-center justify-center"><Youtube className="h-5 w-5 text-zinc-500" /></div>
                      )}
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-white line-clamp-2">{video.title ?? video.video_id}</p>
                        <p className="text-[10px] text-zinc-400 mt-1">
                          {video.views?.toLocaleString() ?? "—"} {isArabic ? "مشاهدة" : "views"}
                        </p>
                      </div>
                    </a>
                  ))}
                </div>
              )}
            </div>
            <p className="text-[10px] text-zinc-500">
              {isArabic
                ? `الفترة المعروضة حسب توقيت التقارير: ${growth?.report_timezone ?? "—"}. أقدم تاريخ متاح في الفترة: ${growth?.earliest_available_date ?? "—"}.`
                : `Provider report timezone: ${growth?.report_timezone ?? "—"}. Earliest available date in range: ${growth?.earliest_available_date ?? "—"}.`}
            </p>
          </>
        )}
      </section>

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
