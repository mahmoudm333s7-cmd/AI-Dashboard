"use client";

import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  AlertTriangle,
  CheckCircle2,
  HelpCircle,
  Link as LinkIcon,
  Mail,
  Share2,
  Zap,
} from "lucide-react";

import { Linkedin, Youtube, Instagram, Facebook } from "@/components/BrandIcons";
import { ApiError, type SocialConnection } from "@/lib/api";
import { loadConnections } from "@/lib/data";
import { useLanguage } from "@/lib/LanguageContext";

interface PlatformRow {
  id: string;
  name: string;
  description: string;
  status: "not_connected" | "coming_soon";
  reason: string;
  icon: React.ComponentType<{ className?: string; style?: React.CSSProperties }>;
  color: string;
}

export default function IntegrationsPage() {
  const [connections, setConnections] = useState<SocialConnection[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [n8nWebhook, setN8nWebhook] = useState("");
  const [n8nSaved, setN8nSaved] = useState(false);
  const { t, dir, language } = useLanguage();
  const isArabic = language === "ar";

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { data } = await loadConnections();
        if (!cancelled) setConnections(data);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof ApiError ? err.message : t.errorTitle);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [t.errorTitle]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const savedN8n = localStorage.getItem("n8n_webhook");
    if (savedN8n) {
      setN8nWebhook(savedN8n);
      setN8nSaved(true);
    }
  }, []);

  const saveN8nWebhook = () => {
    if (!n8nWebhook) return;
    setN8nSaved(true);
    if (typeof window !== "undefined") {
      localStorage.setItem("n8n_webhook", n8nWebhook);
    }
  };

  const platforms: PlatformRow[] = [
    {
      id: "youtube",
      name: isArabic ? "قناة اليوتيوب" : "YouTube Channel",
      description: isArabic
        ? "تحليل قناة عامة من رابط أو @handle، ثم مؤشرات محسوبة من بيانات YouTube."
        : "Analyze a public channel from a link or @handle, with metrics computed from YouTube data.",
      status: "not_connected",
      reason: t.reasonYoutube,
      icon: Youtube,
      color: "#ff0000",
    },
    {
      id: "linkedin",
      name: isArabic ? "لينكد إن" : "LinkedIn",
      description: isArabic
        ? "تحليل أداء المنشورات الفنية ومعدلات التفاعل."
        : "Post performance and engagement analysis.",
      status: "coming_soon",
      reason: t.reasonComingSoon,
      icon: Linkedin,
      color: "#0077b5",
    },
    {
      id: "instagram",
      name: isArabic ? "إنستجرام" : "Instagram",
      description: isArabic
        ? "إحصائيات المتابعين والتفاعل مع الصور والكاروسيل."
        : "Follower metrics and carousel interactions.",
      status: "coming_soon",
      reason: isArabic
        ? "يحتاج حساب Business أو Creator ومراجعة تطبيق من Meta. مؤجل بعد إصدار YouTube."
        : "Needs a Business or Creator account and Meta app review. Deferred until after the YouTube release.",
      icon: Instagram,
      color: "#e1306c",
    },
    {
      id: "facebook",
      name: isArabic ? "فيسبوك" : "Facebook",
      description: isArabic
        ? "ربط الصفحات العامة وتتبع الإعجابات والمتابعين."
        : "Public page likes and follower tracking.",
      status: "coming_soon",
      reason: t.reasonComingSoon,
      icon: Facebook,
      color: "#1877f2",
    },
    {
      id: "gmail",
      name: isArabic ? "الجيميل" : "Gmail",
      description: isArabic ? "إرسال تقارير دورية بالبريد." : "Periodic email reports.",
      status: "coming_soon",
      reason: t.reasonComingSoon,
      icon: Mail,
      color: "#ea4335",
    },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="space-y-8"
      dir={dir}
    >
      <div className={dir === "rtl" ? "text-right" : "text-left"}>
        <h1 className="text-3xl font-extrabold text-white tracking-tight">{t.integrationsTitle}</h1>
        <p className="text-sm text-zinc-400 mt-1">{t.integrationsSubtitle}</p>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-5 flex items-start gap-3"
        >
          <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <p className="text-sm font-bold text-rose-300">{t.errorTitle}</p>
            <p className="text-xs text-rose-200/80 leading-relaxed">{error}</p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-5">
          <div className="flex items-center gap-2 mb-2">
            <Share2 className="w-5 h-5 text-primary" />
            <h3 className="font-bold text-white text-base">{t.socialIntegrations}</h3>
          </div>

          <div className="space-y-4">
            {platforms.map((plat) => {
              const Icon = plat.icon;
              const isConnected = connections.some((c) => c.platform === plat.id);
              const statusLabel = isConnected
                ? t.statusConnected
                : plat.status === "not_connected"
                  ? t.statusNotConnected
                  : t.statusComingSoon;

              return (
                <div
                  key={plat.id}
                  className={`rounded-2xl border border-border glass-panel p-5 flex items-start justify-between gap-4 transition-all hover:border-zinc-800 ${
                    dir === "rtl" ? "text-right" : "text-left"
                  }`}
                >
                  <div className="flex items-start gap-4">
                    <div
                      className="w-12 h-12 rounded-xl flex items-center justify-center text-white shrink-0"
                      style={{
                        backgroundColor: `${plat.color}15`,
                        border: `1px solid ${plat.color}25`,
                      }}
                    >
                      <Icon className="w-5 h-5" style={{ color: plat.color }} />
                    </div>

                    <div className="space-y-1">
                      <h4 className="font-bold text-sm text-white flex items-center gap-2">
                        {plat.name}
                        <span
                          className={`text-[10px] px-2 py-0.5 rounded-full font-bold border ${
                            isConnected
                              ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                              : "bg-zinc-800 text-zinc-400 border-zinc-700"
                          }`}
                        >
                          {statusLabel}
                        </span>
                      </h4>
                      <p className="text-xs text-zinc-400 leading-normal">{plat.description}</p>
                      <p className="text-[10px] text-zinc-500 leading-relaxed mt-1">
                        {plat.reason}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled
                    aria-disabled="true"
                    className="px-4 py-2 rounded-xl text-xs font-bold shrink-0 min-w-[96px] bg-zinc-900 border border-border text-zinc-500 cursor-not-allowed"
                  >
                    {statusLabel}
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        <div className="space-y-5">
          <div className="flex items-center gap-2 mb-2">
            <Zap className="w-5 h-5 text-accent pulse-glowing-indicator" />
            <h3 className="font-bold text-white text-base">{t.n8nGate}</h3>
          </div>

          <div className="rounded-2xl border border-border glass-panel p-5 space-y-5 h-fit">
            <div className="space-y-1.5">
              <span className="text-[10px] text-zinc-500 font-bold block">{t.n8nScenario}</span>
              <p className="text-xs text-zinc-300 leading-relaxed">{t.n8nRecommend}</p>
            </div>

            <div className="space-y-2">
              <label className="text-xs text-zinc-400 font-bold" htmlFor="n8n-webhook">
                {t.n8nWebhookUrl}
              </label>
              <div className="relative">
                <input
                  id="n8n-webhook"
                  type="text"
                  value={n8nWebhook}
                  onChange={(e) => setN8nWebhook(e.target.value)}
                  placeholder="https://primary-n8n.instance/webhook/..."
                  className={`w-full bg-zinc-950/80 border border-border focus:border-accent/50 rounded-xl py-3 ${
                    dir === "rtl" ? "pr-3.5 pl-10" : "pl-3.5 pr-10"
                  } text-xs text-white placeholder-zinc-600 focus:outline-none transition-colors`}
                />
                <LinkIcon
                  className={`absolute ${dir === "rtl" ? "left-3.5" : "right-3.5"} top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500`}
                />
              </div>
            </div>

            <button
              onClick={saveN8nWebhook}
              disabled={!n8nWebhook}
              className={`w-full py-3 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer ${
                n8nSaved
                  ? "bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 cursor-default"
                  : !n8nWebhook
                    ? "bg-zinc-800 text-zinc-500 border border-zinc-700 cursor-not-allowed"
                    : "bg-accent hover:bg-indigo-600 text-white shadow-lg shadow-accent/20"
              }`}
            >
              {n8nSaved ? (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  {t.n8nSavedLocally}
                </>
              ) : (
                <>
                  <Zap className="w-4 h-4" />
                  {t.n8nSaveBtn}
                </>
              )}
            </button>

            <div className="pt-4 border-t border-border/60 space-y-2">
              <span className="text-[10px] text-zinc-500 font-bold flex items-center gap-1.5">
                <HelpCircle className="w-3.5 h-3.5" /> {t.n8nHowTo}
              </span>
              <p className="text-[10px] text-zinc-400 leading-normal whitespace-pre-line">
                {t.n8nStep1}
                <br />
                {t.n8nStep2}
                <br />
                {t.n8nStep3}
                <br />
                {t.n8nStep4}
              </p>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
