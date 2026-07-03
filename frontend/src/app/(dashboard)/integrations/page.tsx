"use client";

import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Share2, 
  Mail, 
  Zap, 
  CheckCircle2, 
  AlertCircle,
  Link as LinkIcon,
  HelpCircle,
  Key,
  X
} from "lucide-react";
import { Linkedin, Youtube, Instagram, Facebook } from "@/components/BrandIcons";
import { apiRequest, SocialConnection } from "@/lib/api";
import { useLanguage } from "@/lib/LanguageContext";

export default function IntegrationsPage() {
  const [connections, setConnections] = useState<SocialConnection[]>([]);
  const [loadingPlatform, setLoadingPlatform] = useState<string | null>(null);
  const [n8nWebhook, setN8nWebhook] = useState("");
  const [n8nConnected, setN8nConnected] = useState(false);
  const { t, dir, language } = useLanguage();

  // Connection modal states
  const [activeModalPlatform, setActiveModalPlatform] = useState<string | null>(null);
  const [modalKeyInput, setModalKeyInput] = useState("");

  const fetchConnections = async () => {
    try {
      const data = await apiRequest("/social/connections");
      setConnections(data);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchConnections();
    if (typeof window !== "undefined") {
      const savedN8n = localStorage.getItem("n8n_webhook");
      if (savedN8n) {
        setN8nWebhook(savedN8n);
        setN8nConnected(true);
      }
    }
  }, []);

  const handleToggleConnect = async (platform: string) => {
    const isConnected = connections.some(c => c.platform === platform);
    if (isConnected) {
      setLoadingPlatform(platform);
      try {
        await apiRequest(`/social/disconnect/${platform}`, { method: "DELETE" });
        setConnections(prev => prev.filter(c => c.platform !== platform));
      } catch (e) {
        console.error(e);
      } finally {
        setLoadingPlatform(null);
      }
    } else {
      setModalKeyInput("");
      setActiveModalPlatform(platform);
    }
  };

  const handleSaveRealConnection = async () => {
    if (!activeModalPlatform || !modalKeyInput.trim()) return;
    const plat = activeModalPlatform;
    setLoadingPlatform(plat);
    setActiveModalPlatform(null);

    try {
      // Send connection to backend
      const newConn = await apiRequest(`/social/connect/${plat}`, { 
        method: "POST",
        headers: {
          "X-Integration-Key": modalKeyInput
        }
      });
      setConnections(prev => [...prev, newConn]);
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingPlatform(null);
    }
  };

  const saveN8nWebhook = () => {
    if (!n8nWebhook) return;
    setN8nConnected(true);
    if (typeof window !== "undefined") {
      localStorage.setItem("n8n_webhook", n8nWebhook);
    }
  };

  const platforms = [
    {
      id: "linkedin",
      name: language === "ar" ? "لينكد إن بروفيشينال" : "LinkedIn Professional",
      description: language === "ar" 
        ? "تحليل أداء منشوراتك الفنية، وحصد معدلات التفاعل والمشاركات وتصنيف مشاعر القراء." 
        : "Analyze tech posts performance, retrieve engagement shares, and classify reader sentiments.",
      icon: Linkedin,
      color: "#0077b5"
    },
    {
      id: "youtube",
      name: language === "ar" ? "قناة اليوتيوب" : "YouTube Channel",
      description: language === "ar" 
        ? "متابعة نسب المشاهدات، المشتركين، أداء الفيديوهات الطويلة والـ Shorts، وتوليد نصوص الفيديوهات." 
        : "Monitor views, subscribers, video/shorts performance, and auto-generate transcripts.",
      icon: Youtube,
      color: "#ff0000"
    },
    {
      id: "instagram",
      name: language === "ar" ? "إنستجرام بزنس" : "Instagram Business",
      description: language === "ar" 
        ? "إحصائيات كاملة للمتابعين والتفاعل مع الصور والكاروسيل، وتوليد نصوص إبداعية للصور." 
        : "Followers metrics, carousel interactions, and AI creative caption generations.",
      icon: Instagram,
      color: "#e1306c"
    },
    {
      id: "facebook",
      name: language === "ar" ? "صفحة الفيسبوك" : "Facebook Page",
      description: language === "ar" 
        ? "ربط الصفحات العامة وتتبع الإعجابات والمتابعين وتقييم منشوراتك الإعلانية والعادية." 
        : "Link public pages, track likes/followers, and evaluate ad performance.",
      icon: Facebook,
      color: "#1877f2"
    },
    {
      id: "gmail",
      name: language === "ar" ? "موصل الجيميل" : "Gmail Connector",
      description: language === "ar" 
        ? "إرسال التقارير الشهرية بالبريد وتتبع الإخطارات المباشرة من المساعد الذكي." 
        : "Send monthly consolidated reports and receive immediate notifications from the assistant.",
      icon: Mail,
      color: "#ea4335"
    }
  ];

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="space-y-8"
      dir={dir}
    >
      {/* Title */}
      <div className={dir === "rtl" ? "text-right" : "text-left"}>
        <h1 className="text-3xl font-extrabold text-white tracking-tight">{t.integrationsTitle}</h1>
        <p className="text-sm text-zinc-400 mt-1">{t.integrationsSubtitle}</p>
      </div>

      {/* Grid: Integrations List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* Social Platforms column */}
        <div className="space-y-5">
          <div className={`flex items-center gap-2 mb-2 ${dir === "rtl" ? "justify-start" : "justify-start"}`}>
            <Share2 className="w-5 h-5 text-primary" />
            <h3 className="font-bold text-white text-base">{t.socialIntegrations}</h3>
          </div>

          <div className="space-y-4">
            {platforms.map((plat) => {
              const isConnected = connections.some(c => c.platform === plat.id);
              const activeConn = connections.find(c => c.platform === plat.id);
              const Icon = plat.icon;

              return (
                <div 
                  key={plat.id}
                  className={`rounded-2xl border border-border glass-panel p-5 flex items-start justify-between gap-4 transition-all hover:border-zinc-800 ${dir === "rtl" ? "text-right" : "text-left"}`}
                >
                  <div className="flex items-start gap-4">
                    {/* Platform Brand Icon */}
                    <div 
                      className="w-12 h-12 rounded-xl flex items-center justify-center text-white shrink-0"
                      style={{ backgroundColor: `${plat.color}15`, border: `1px solid ${plat.color}25` }}
                    >
                      <Icon className="w-5 h-5" style={{ color: plat.color }} />
                    </div>

                    <div className="space-y-1">
                      <h4 className={`font-bold text-sm text-white flex items-center gap-2 ${dir === "rtl" ? "flex-row" : "flex-row-reverse"}`}>
                        {plat.name}
                        {isConnected && (
                          <span className="text-[10px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded-full font-bold">
                            {t.activeBadge}
                          </span>
                        )}
                      </h4>
                      <p className="text-xs text-zinc-400 leading-normal">{plat.description}</p>
                      {isConnected && activeConn?.account_name && (
                        <p className="text-[10px] text-zinc-500 mt-1">
                          {language === "ar" ? "الحساب المتصل: " : "Connected Profile: "} {activeConn.account_name}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Connection Button Switcher */}
                  <button
                    onClick={() => handleToggleConnect(plat.id)}
                    disabled={loadingPlatform === plat.id}
                    className={`px-4 py-2 rounded-xl text-xs font-bold transition-all shrink-0 min-w-[90px] flex items-center justify-center gap-1.5 cursor-pointer ${
                      isConnected 
                        ? "bg-zinc-900 border border-border hover:border-rose-500/20 text-zinc-400 hover:text-rose-400" 
                        : "bg-primary hover:bg-violet-650 text-white shadow-md shadow-primary/10"
                    }`}
                  >
                    {loadingPlatform === plat.id ? (
                      <span className="animate-spin rounded-full h-3 w-3 border border-current border-t-transparent"></span>
                    ) : isConnected ? (
                      t.disconnectBtn
                    ) : (
                      t.connectBtn
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* n8n Automation Workflows column */}
        <div className="space-y-5">
          <div className={`flex items-center gap-2 mb-2 ${dir === "rtl" ? "justify-start" : "justify-start"}`}>
            <Zap className="w-5 h-5 text-accent pulse-glowing-indicator" />
            <h3 className="font-bold text-white text-base">{t.n8nGate}</h3>
          </div>

          <div className="rounded-2xl border border-border glass-panel p-5 space-y-5 h-fit">
            <div className="space-y-1.5">
              <span className="text-[10px] text-zinc-500 font-bold block">{language === "ar" ? "سيناريو الأتمتة الموصى به:" : "Recommended Scenario:"}</span>
              <p className="text-xs text-zinc-300 leading-relaxed">
                {t.n8nRecommend}
              </p>
            </div>

            {/* n8n Webhook input */}
            <div className="space-y-2">
              <label className="text-xs text-zinc-400 font-bold">{t.n8nWebhookUrl}</label>
              <div className="relative">
                <input
                  type="text"
                  value={n8nWebhook}
                  onChange={(e) => setN8nWebhook(e.target.value)}
                  placeholder="https://primary-n8n.instance/webhook/..."
                  className={`w-full bg-zinc-950/80 border border-border focus:border-accent/50 rounded-xl py-3 ${dir === "rtl" ? "pr-3.5 pl-10" : "pl-3.5 pr-10"} text-xs text-white placeholder-zinc-650 focus:outline-none transition-colors`}
                />
                <LinkIcon className={`absolute ${dir === "rtl" ? "left-3.5" : "right-3.5"} top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500`} />
              </div>
            </div>

            <button
              onClick={saveN8nWebhook}
              disabled={!n8nWebhook}
              className={`w-full py-3 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer ${
                n8nConnected 
                  ? "bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 cursor-default" 
                  : !n8nWebhook 
                    ? "bg-zinc-800 text-zinc-500 border border-zinc-700 cursor-not-allowed" 
                    : "bg-accent hover:bg-indigo-650 text-white shadow-lg shadow-accent/20"
              }`}
            >
              {n8nConnected ? (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  {t.n8nConnected}
                </>
              ) : (
                <>
                  <Zap className="w-4 h-4" />
                  {t.n8nConnectBtn}
                </>
              )}
            </button>

            {/* How-to guidelines */}
            <div className="pt-4 border-t border-border/60 space-y-2">
              <span className="text-[10px] text-zinc-500 font-bold flex items-center gap-1.5">
                <HelpCircle className="w-3.5 h-3.5" /> {t.n8nHowTo}
              </span>
              <p className="text-[10px] text-zinc-400 leading-normal whitespace-pre-line">
                {t.n8nStep1}<br />
                {t.n8nStep2}<br />
                {t.n8nStep3}<br />
                {t.n8nStep4}
              </p>
            </div>
          </div>
        </div>

      </div>

      {/* Interactive Modal */}
      <AnimatePresence>
        {activeModalPlatform && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className={`max-w-md w-full rounded-2xl glass-panel border border-border/60 p-6 space-y-5 shadow-2xl relative ${dir === "rtl" ? "text-right" : "text-left"}`}
            >
              <button 
                onClick={() => setActiveModalPlatform(null)}
                className={`absolute ${dir === "rtl" ? "left-4" : "right-4"} top-4 p-1 hover:bg-zinc-800 rounded-md text-zinc-550 hover:text-white transition-colors`}
              >
                <X className="w-4 h-4" />
              </button>

              <div className={`flex items-center gap-3 border-b border-border pb-3 ${dir === "rtl" ? "justify-start" : "justify-start"}`}>
                <div className="p-2 rounded-lg bg-primary/20 text-primary">
                  <Key className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-white text-base">
                    {t.connectModalTitle.replace("{platform}", activeModalPlatform.toUpperCase())}
                  </h3>
                  <p className="text-[10px] text-zinc-500">Secure AES Connection Integration</p>
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-xs text-zinc-300 font-bold">{t.connectModalKeyLabel}</label>
                <input 
                  type="password"
                  value={modalKeyInput}
                  onChange={(e) => setModalKeyInput(e.target.value)}
                  placeholder={activeModalPlatform === "gmail" ? "user@gmail.com API Token" : "oauth-token-..."}
                  className="w-full bg-zinc-950/80 border border-border focus:border-primary/50 rounded-xl py-3 px-4 text-xs text-white focus:outline-none font-mono"
                />
              </div>

              <div className={`flex items-center justify-end gap-3 pt-2 ${dir === "rtl" ? "flex-row-reverse" : "flex-row"}`}>
                <button
                  onClick={() => setActiveModalPlatform(null)}
                  className="px-4 py-2 rounded-xl bg-zinc-900 border border-border text-xs text-zinc-400 hover:text-white transition-all cursor-pointer"
                >
                  {t.connectModalCancel}
                </button>
                <button
                  onClick={handleSaveRealConnection}
                  disabled={!modalKeyInput.trim()}
                  className="px-4 py-2 rounded-xl bg-primary hover:bg-violet-650 text-xs text-white font-bold transition-all shadow-md shadow-primary/10 disabled:opacity-40 cursor-pointer"
                >
                  {t.connectModalSave}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

