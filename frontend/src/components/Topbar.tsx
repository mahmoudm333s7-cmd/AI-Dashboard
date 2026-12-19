"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { API_BASE_URL, apiRequest, clearAuthToken } from "@/lib/api";
import { Bell, Globe, LogOut, Search, ChevronDown } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useLanguage } from "@/lib/LanguageContext";

export default function Topbar() {
  const [serverOnline, setServerOnline] = useState(false);
  const [currentUser, setCurrentUser] = useState<{ full_name?: string | null; email?: string | null } | null>(null);
  const [showNotifications, setShowNotifications] = useState(false);
  const router = useRouter();
  const { language, setLanguage, t, dir } = useLanguage();

  const signOut = async () => {
    try { await apiRequest("/auth/logout", { method: "POST" }); }
    finally { clearAuthToken(); router.push("/login"); }
  };

  useEffect(() => {
    let mounted = true;
    const checkServer = async () => {
      try {
        const res = await fetch(`${API_BASE_URL.replace(/\/$/, "")}/health`, { cache: "no-store", credentials: "include" });
        if (mounted) setServerOnline(res.ok);
      } catch { if (mounted) setServerOnline(false); }
    };
    void checkServer();
    void apiRequest<{ full_name?: string | null; email?: string | null }>("/auth/me")
      .then((user) => { if (mounted) setCurrentUser(user); })
      .catch(() => { if (mounted) setCurrentUser(null); });
    const interval = setInterval(checkServer, 30000);
    return () => { mounted = false; clearInterval(interval); };
  }, []);

  const toggleLanguage = () => setLanguage(language === "ar" ? "en" : "ar");
  const notifications: { id: number; text: string; time: string }[] = [];

  return (
    <header className="h-[76px] sticky top-0 z-20 px-4 sm:px-6 lg:px-9 flex items-center justify-between gap-4 border-b border-white/[0.055] bg-[#080d13]/80 backdrop-blur-2xl" dir={dir}>
      <div className="min-w-0 flex-1 max-w-xl">
        <div className="relative">
          <Search size={16} className={`absolute top-1/2 -translate-y-1/2 text-slate-600 ${dir === "rtl" ? "right-4" : "left-4"}`} />
          <input type="search" placeholder={t.searchPlaceholder} aria-label={t.searchPlaceholder}
            className={`w-full h-10 rounded-xl border border-white/[0.07] bg-white/[0.035] hover:bg-white/[0.05] focus:bg-white/[0.055] focus:border-[#3B82F6]/40 text-[12px] text-slate-200 placeholder:text-slate-600 transition-all outline-none ${dir === "rtl" ? "pr-11 pl-4 text-right" : "pl-11 pr-4"}`} />
          <kbd className={`hidden sm:block absolute top-1/2 -translate-y-1/2 px-1.5 py-0.5 rounded-md border border-white/[0.08] bg-white/[0.04] text-[9px] font-mono text-slate-600 ${dir === "rtl" ? "left-3" : "right-3"}`}>⌘ K</kbd>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        <div className="hidden sm:flex items-center gap-2 px-3 py-2 rounded-lg border border-white/[0.06] bg-white/[0.025]">
          <span className={`w-1.5 h-1.5 rounded-full ${serverOnline ? "bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,.65)]" : "bg-amber-400"}`} />
          <span className="text-[10px] font-medium text-slate-500">{serverOnline ? t.apiConnected : t.apiOffline}</span>
        </div>

        <button onClick={toggleLanguage} title="Switch language" className="h-9 px-3 rounded-lg border border-white/[0.07] bg-white/[0.025] hover:bg-white/[0.07] text-slate-400 hover:text-[#93C5FD] flex items-center gap-2 text-[10px] font-bold tracking-wider transition-colors">
          <Globe size={15} /><span>{language === "ar" ? "EN" : "AR"}</span>
        </button>

        <div className="relative">
          <button onClick={() => setShowNotifications(!showNotifications)} aria-label={t.recentNotifications} className="w-9 h-9 rounded-lg border border-white/[0.07] bg-white/[0.025] hover:bg-white/[0.07] text-slate-400 hover:text-white flex items-center justify-center transition-colors">
            <Bell size={16} />
          </button>
          <AnimatePresence>
            {showNotifications && <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }} className={`absolute top-12 w-72 rounded-xl border border-white/10 bg-[#101923] p-4 shadow-2xl z-50 ${dir === "rtl" ? "left-0" : "right-0"}`}>
              <h4 className="text-xs font-semibold text-slate-200 mb-2">{t.recentNotifications}</h4>
              <p className="py-5 text-center text-[11px] text-slate-500">{t.noNotifications}</p>
            </motion.div>}
          </AnimatePresence>
        </div>

        <div className={`hidden sm:flex items-center gap-2.5 ${dir === "rtl" ? "border-r pr-3" : "border-l pl-3"} border-white/[0.08]`}>
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#1e3a8a] to-[#172b40] border border-[#3B82F6]/25 flex items-center justify-center text-[10px] font-bold text-[#DBEAFE]">{(currentUser?.full_name || currentUser?.email || "NT").trim().slice(0, 2).toUpperCase()}</div>
          <div className="hidden lg:block"><p className="text-[11px] font-semibold text-slate-200">{currentUser?.full_name || currentUser?.email || (language === "ar" ? "حسابي" : "My account")}</p><p className="text-[9px] text-slate-600 mt-0.5">{t.userRole}</p></div>
          <ChevronDown size={13} className="text-slate-600" />
        </div>
        <button type="button" onClick={signOut} title={language === "ar" ? "تسجيل الخروج" : "Sign out"} aria-label={language === "ar" ? "تسجيل الخروج" : "Sign out"} className="w-9 h-9 rounded-lg border border-white/[0.07] bg-white/[0.025] text-slate-500 hover:text-rose-300 hover:border-rose-400/25 hover:bg-rose-400/[0.06] flex items-center justify-center transition-colors">
          <LogOut size={15} />
        </button>
      </div>
    </header>
  );
}
