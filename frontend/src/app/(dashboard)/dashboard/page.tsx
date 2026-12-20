"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Activity, AlertTriangle, ArrowUpRight, BarChart3, Eye, RefreshCw, Users } from "lucide-react";
import { Youtube } from "@/components/BrandIcons";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import {
  ApiError,
  getYouTubeGrowth,
  listYouTubeOAuthConnections,
  type YouTubeGrowthResponse,
  type YouTubeOAuthConnection,
} from "@/lib/api";
import { useLanguage } from "@/lib/LanguageContext";
import { isDemoEnabled, loadMetrics, loadConnections } from "@/lib/data";
import type { PostMetric, SocialConnection } from "@/lib/api";

function compact(value: number | null): string {
  if (value === null || !Number.isFinite(value)) return "—";
  return Intl.NumberFormat(undefined, { notation: "compact", maximumFractionDigits: 1 }).format(value);
}

function dateLabel(value: string, language: "ar" | "en"): string {
  const parsed = new Date(`${value}T12:00:00Z`);
  return new Intl.DateTimeFormat(language === "ar" ? "ar-EG" : "en", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(parsed);
}

export default function DashboardPage() {
  const { dir, language } = useLanguage();
  const [connections, setConnections] = useState<YouTubeOAuthConnection[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [growth, setGrowth] = useState<YouTubeGrowthResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [demoMode, setDemoMode] = useState(false);
  const [demoMetrics, setDemoMetrics] = useState<PostMetric[]>([]);
  const [demoConnections, setDemoConnections] = useState<SocialConnection[]>([]);

  const isArabic = language === "ar";
  const selected = connections.find((item) => item.id === selectedId) ?? null;

  const loadOverview = useCallback(async (quiet = false) => {
    if (quiet) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      // Resolve demo mode before any owner-only API request.
      if (await isDemoEnabled()) {
        const [metricsResult, connectionsResult] = await Promise.all([loadMetrics(), loadConnections()]);
        setDemoMode(true);
        setDemoMetrics(metricsResult.data);
        setDemoConnections(connectionsResult.data);
        setConnections([]);
        setSelectedId(null);
        setGrowth(null);
        return;
      }
      setDemoMode(false);
      setDemoMetrics([]);
      setDemoConnections([]);
      const linked = await listYouTubeOAuthConnections();
      setConnections(linked);
      const activeId = linked.some((item) => item.id === selectedId)
        ? selectedId
        : linked[0]?.id ?? null;
      setSelectedId(activeId);
      if (activeId === null) {
        setGrowth(null);
        return;
      }
      const report = await getYouTubeGrowth(activeId);
      setGrowth(report);
    } catch (err) {
      setGrowth(null);
      setError(err instanceof ApiError ? err.message : (isArabic ? "تعذر تحميل بيانات القناة." : "Could not load channel data."));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [selectedId, isArabic]);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  const points = useMemo(() => growth?.daily.slice(-28) ?? [], [growth]);
  const hasData = points.some((point) => point.views !== null || point.subscribers_gained !== null || point.subscribers_lost !== null);
  const latestPoint = points[points.length - 1] ?? null;
  const totalViews = latestPoint?.views ?? null;
  const gained = latestPoint?.subscribers_gained ?? null;
  const lost = latestPoint?.subscribers_lost ?? null;
  const chartData = points.map((point) => ({
    date: dateLabel(point.date, language),
    views: point.views,
  }));

  const changeChannel = async (id: number) => {
    setSelectedId(id);
    setLoading(true);
    setError(null);
    try {
      setGrowth(await getYouTubeGrowth(id));
    } catch (err) {
      setGrowth(null);
      setError(err instanceof ApiError ? err.message : (isArabic ? "تعذر تحميل بيانات القناة." : "Could not load channel data."));
    } finally {
      setLoading(false);
    }
  };

  const cards = [
    { label: isArabic ? "مشاهدات أحدث يوم مُبلّغ" : "Views · latest reported day", value: compact(totalViews), icon: Eye },
    { label: isArabic ? "مشتركون مكتسبون · أحدث يوم" : "Subscribers gained · latest day", value: compact(gained), icon: Users },
    { label: isArabic ? "مشتركون مفقودون · أحدث يوم" : "Subscribers lost · latest day", value: compact(lost), icon: Activity },
  ];

  if (demoMode) {
    const demoViews = demoMetrics.reduce((sum, item) => sum + (item.views || 0), 0);
    const demoLikes = demoMetrics.reduce((sum, item) => sum + (item.likes || 0), 0);
    const demoCards = [
      { label: isArabic ? "إجمالي المشاهدات" : "Total views", value: compact(demoViews), icon: Eye },
      { label: isArabic ? "إجمالي الإعجابات" : "Total likes", value: compact(demoLikes), icon: Activity },
      { label: isArabic ? "المنشورات التجريبية" : "Demo posts", value: compact(demoMetrics.length), icon: Users },
    ];
    return (
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-7" dir={dir}>
        <div className="flex items-center justify-between gap-4">
          <div><p className="text-[10px] uppercase tracking-[.22em] text-[#60A5FA] font-bold">NEXTTAKE / DEMO</p>
            <h1 className="mt-2 text-3xl font-extrabold text-white">{isArabic ? "نظرة عامة تجريبية" : "Demo overview"}</h1>
            <p className="mt-1 text-sm text-slate-400">{isArabic ? "استكشف NextTake ببيانات توضيحية دون الاتصال بخادم API الحقيقي." : "Explore NextTake with sample data, without contacting the live API server."}</p></div>
          <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-xs font-bold text-amber-300">DEMO MODE</span>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {demoCards.map((card) => { const Icon = card.icon; return <div key={card.label} className="rounded-2xl border border-[#252B36] bg-[#11151D] p-5"><div className="flex items-center justify-between"><span className="text-xs text-slate-400">{card.label}</span><Icon size={17} className="text-[#60A5FA]" /></div><p className="mt-5 text-3xl font-bold text-white">{card.value}</p></div>; })}
        </div>
        <section className="space-y-3 rounded-2xl border border-[#252B36] bg-[#11151D] p-6">
          <h2 className="font-bold text-white">{isArabic ? "أمثلة من مساحة العمل" : "Sample workspace activity"}</h2>
          {demoConnections.length > 0 && <p className="text-xs text-slate-400">{isArabic ? "الحسابات التجريبية: " : "Sample accounts: "}{demoConnections.map((item) => item.account_name).join(", ")}</p>}
          {demoMetrics.length === 0 ? <p className="text-sm text-slate-500">{isArabic ? "لا توجد بيانات تجريبية متاحة." : "No sample data is available."}</p> : demoMetrics.slice(0, 6).map((item) => <div key={item.id} className="flex items-center justify-between gap-4 rounded-xl border border-[#252B36] bg-black/20 p-3"><div className="min-w-0"><p className="truncate text-sm font-semibold text-slate-200">{item.title || item.content_snippet || item.platform}</p><p className="mt-1 text-[10px] text-slate-500">{item.platform}</p></div><span className="shrink-0 text-xs text-slate-400">{compact(item.views)} views</span></div>)}
          <p className="text-[10px] text-slate-500">{isArabic ? "هذه بيانات تجريبية وليست بيانات قناة حقيقية." : "Sample data only — not real channel analytics."}</p>
        </section>
      </motion.div>
    );
  }

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}
      className="space-y-7" dir={dir}>
      <div className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${dir === "rtl" ? "text-right" : "text-left"}`}>
        <div>
          <p className="text-[10px] uppercase tracking-[.22em] text-[#60A5FA] font-bold">NEXTTAKE / WORKSPACE</p>
          <h1 className="text-3xl font-extrabold text-white tracking-tight mt-2">{isArabic ? "نظرة عامة على القناة" : "Channel overview"}</h1>
          <p className="text-sm text-slate-400 mt-1">{isArabic ? "ملخص مبني على تقارير YouTube Analytics المحفوظة لقناتك." : "A snapshot built from your stored YouTube Analytics reports."}</p>
        </div>
        <div className="flex items-center gap-2">
          {connections.length > 1 && (
            <select value={selectedId ?? ""} onChange={(event) => void changeChannel(Number(event.target.value))}
              aria-label={isArabic ? "اختر القناة" : "Select channel"}
              className="h-10 max-w-[220px] rounded-xl border border-[#252B36] bg-[#11151D] px-3 text-xs text-slate-200">
              {connections.map((item) => <option key={item.id} value={item.id}>{item.account_name ?? item.external_account_id}</option>)}
            </select>
          )}
          <button type="button" onClick={() => void loadOverview(true)} disabled={loading || refreshing}
            className="h-10 px-4 rounded-xl border border-[#252B36] bg-[#11151D] text-xs font-semibold text-slate-300 hover:text-white hover:border-[#3B82F6]/50 disabled:opacity-50 inline-flex items-center gap-2">
            <RefreshCw size={14} className={refreshing ? "animate-spin" : ""} /> {isArabic ? "تحديث" : "Refresh"}
          </button>
        </div>
      </div>

      {error && <div role="alert" className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 flex gap-3 text-sm text-rose-200">
        <AlertTriangle size={18} className="shrink-0" /> <span>{error}</span>
      </div>}

      {!loading && connections.length === 0 && (
        <section className="rounded-2xl border border-[#252B36] bg-[#11151D] p-8 text-center">
          <div className="mx-auto mb-4 h-12 w-12 rounded-2xl bg-[#3B82F6]/10 text-[#60A5FA] grid place-items-center"><BarChart3 size={22} /></div>
          <h2 className="text-lg font-bold text-white">{isArabic ? "ابدأ بربط قناة YouTube" : "Connect your YouTube channel"}</h2>
          <p className="mx-auto mt-2 max-w-lg text-sm text-slate-400">{isArabic ? "اربط القناة بموافقتك عبر Google OAuth حتى نتمكن من عرض بيانات YouTube Analytics الخاصة بك." : "Authorize your channel through Google OAuth to view your private YouTube Analytics reports."}</p>
          <Link href="/integrations" className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#3B82F6] px-5 py-3 text-sm font-bold text-white hover:bg-blue-500">
            {isArabic ? "ربط قناة" : "Connect channel"} <ArrowUpRight size={15} />
          </Link>
        </section>
      )}

      {!loading && connections.length > 0 && !hasData && (
        <section className="rounded-2xl border border-[#3B82F6]/25 bg-[#11151D] p-7">
          <h2 className="text-lg font-bold text-white">{isArabic ? "قناتك متصلة، لكن لا توجد تقارير محفوظة بعد" : "Your channel is connected, but no reports are stored yet"}</h2>
          <p className="mt-2 text-sm leading-6 text-slate-400">{isArabic ? "تبدأ المزامنة الأولى تلقائيًا بعد ربط القناة إذا كان التفويض يسمح بالمزامنة الخلفية. إذا لم تظهر البيانات بعد قليل، افتح Analytics وشغّل المزامنة يدويًا. لن نعرض أرقامًا تجريبية." : "The first sync is queued automatically after linking when background authorization is available. If no data appears after a short wait, open Analytics and run a manual sync. We never show demo numbers."}</p>
          <Link href="/analytics" className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#3B82F6] px-5 py-3 text-sm font-bold text-white hover:bg-blue-500">
            {isArabic ? "فتح التحليلات ومزامنة البيانات" : "Open analytics & sync"} <ArrowUpRight size={15} />
          </Link>
        </section>
      )}

      {(loading || hasData) && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {cards.map((card) => {
              const Icon = card.icon;
              return <div key={card.label} className="rounded-2xl border border-[#252B36] bg-[#11151D] p-5">
                <div className="flex items-center justify-between"><span className="text-xs text-slate-400">{card.label}</span><Icon size={17} className="text-[#60A5FA]" /></div>
                <p className="mt-5 text-3xl font-bold text-white tabular-nums">{loading ? "…" : card.value}</p>
              </div>;
            })}
          </div>

          <section className="rounded-2xl border border-[#252B36] bg-[#11151D] p-5 sm:p-6">
            <div className="mb-5 flex items-start justify-between gap-4">
              <div><h2 className="font-bold text-white">{isArabic ? "اتجاه المشاهدات" : "Views trend"}</h2>
                <p className="mt-1 text-xs text-slate-500">{isArabic ? `أحدث يوم متاح: ${latestPoint?.date ?? "—"} · قد تتأخر معالجة YouTube من 48 إلى 72 ساعة · القيم اليومية الخام` : `Latest available report day: ${latestPoint?.date ?? "—"} · YouTube processing may lag 48–72 hours · raw daily values`}</p></div>
              <span className="rounded-lg border border-[#252B36] px-2.5 py-1 text-[10px] text-slate-400">{growth?.report_timezone ?? "America/Los_Angeles"}</span>
            </div>
            <div className="h-[280px]">
              {loading ? <div className="h-full animate-pulse rounded-xl bg-white/[0.03]" /> : (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData}>
                    <defs><linearGradient id="nexttake-views" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.35} /><stop offset="95%" stopColor="#3B82F6" stopOpacity={0} />
                    </linearGradient></defs>
                    <CartesianGrid stroke="#252B36" strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="date" stroke="#64748b" tickLine={false} axisLine={false} fontSize={10} />
                    <YAxis stroke="#64748b" tickLine={false} axisLine={false} fontSize={10} tickFormatter={compact} />
                    <Tooltip contentStyle={{ background: "#090B10", border: "1px solid #252B36", borderRadius: 12, color: "#E5E7EB" }} />
                    <Area type="monotone" dataKey="views" stroke="#3B82F6" strokeWidth={2} fill="url(#nexttake-views)" connectNulls={false} />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </div>
          </section>
          <p className="text-[10px] text-slate-500">
            {isArabic
              ? `المصدر: YouTube Analytics API. نعرض مؤشرات YouTube الخام دون جمعها أو اشتقاق درجات إضافية قبل استيفاء متطلبات سياسة YouTube. تواريخ التقارير بتوقيت المحيط الهادئ (PT)؛ أوقات التحديث حسب جهازك. آخر مزامنة: ${selected?.last_synced_at ? new Date(selected.last_synced_at).toLocaleString("ar-EG") : "غير متاحة"}.`
              : `Source: YouTube Analytics API. Raw YouTube metrics are shown without custom aggregation or derived scores until the required YouTube policy approval is in place. Report dates use Pacific Time (PT); refresh timestamps use your device timezone. Last sync: ${selected?.last_synced_at ? new Date(selected.last_synced_at).toLocaleString() : "not available"}.`}
          </p>
        </>
      )}
    </motion.div>
  );
}
