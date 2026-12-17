"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { clearAuthToken, getAuthToken } from "@/lib/api";
import { Bell, ChevronDown, Globe, LogOut, Search } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useLanguage } from "@/lib/LanguageContext";

export default function Topbar() {
  const [serverOnline, setServerOnline] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const router = useRouter();
  const { language, setLanguage, t, dir } = useLanguage();

  useEffect(() => {
    setAuthenticated(Boolean(getAuthToken()));
  }, []);

  const signOut = () => {
    clearAuthToken();
    router.push("/login");
  };

  // Test connection to FastAPI local server
  useEffect(() => {
    const checkServer = async () => {
      try {
        const res = await fetch("http://localhost:8000/");
        if (res.ok) {
          setServerOnline(true);
        } else {
          setServerOnline(false);
        }
      } catch {
        setServerOnline(false);
      }
    };
    checkServer();
    const interval = setInterval(checkServer, 10000);
    return () => clearInterval(interval);
  }, []);

  // There is no notifications source yet, so the list stays empty instead of
  // showing invented activity. Wire it to a real feed when one exists.
  const notifications: { id: number; text: string; time: string }[] = [];

  const toggleLanguage = () => {
    setLanguage(language === "ar" ? "en" : "ar");
  };

  return (
    <header
      className="h-16 border-b border-border bg-background/50 backdrop-blur-md sticky top-0 z-20 px-6 flex items-center justify-between"
      dir={dir}
    >
      {/* Search Input Box */}
      <div className="relative w-64 md:w-96">
        <span
          className={`absolute inset-y-0 ${dir === "rtl" ? "right-0 pr-3" : "left-0 pl-3"} flex items-center pointer-events-none text-zinc-500`}
        >
          <Search className="w-4 h-4" />
        </span>
        <input
          type="text"
          placeholder={t.searchPlaceholder}
          className={`w-full bg-zinc-900/50 hover:bg-zinc-900 border border-border hover:border-zinc-800 rounded-xl py-2 ${dir === "rtl" ? "pr-10 pl-4" : "pl-10 pr-4"} text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-primary/50 transition-all`}
        />
        <div
          className={`absolute inset-y-0 ${dir === "rtl" ? "left-3" : "right-3"} hidden md:flex items-center text-[10px] text-zinc-500 font-mono bg-zinc-800/80 px-1.5 py-0.5 rounded border border-zinc-700 h-fit self-center`}
        >
          ⌘K
        </div>
      </div>

      {/* Utilities */}
      <div className="flex items-center gap-4">
        {/* API connection indicator */}
        <div
          className={`flex items-center gap-2 px-3 py-1.5 rounded-full border text-[11px] font-medium transition-all ${
            serverOnline
              ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-400"
              : "bg-amber-500/10 border-amber-500/20 text-amber-400"
          }`}
        >
          <span className="relative flex h-2 w-2">
            <span
              className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${
                serverOnline ? "bg-emerald-400" : "bg-amber-400"
              }`}
            ></span>
            <span
              className={`relative inline-flex rounded-full h-2 w-2 ${
                serverOnline ? "bg-emerald-500" : "bg-amber-500"
              }`}
            ></span>
          </span>
          <span>{serverOnline ? t.apiConnected : t.apiOffline}</span>
        </div>

        {/* Language switch button */}
        <button
          onClick={toggleLanguage}
          className="p-2 rounded-xl bg-zinc-900/50 border border-border hover:border-zinc-800 text-zinc-400 hover:text-white transition-all flex items-center gap-1.5 text-xs font-bold font-mono"
          title="Switch Language"
        >
          <Globe className="w-4 h-4 text-primary" />
          <span>{language === "ar" ? "EN" : "AR"}</span>
        </button>

        {/* Notifications dropdown */}
        <div className="relative">
          <button
            onClick={() => setShowNotifications(!showNotifications)}
            className="p-2 rounded-xl bg-zinc-900/50 border border-border hover:border-zinc-800 text-zinc-400 hover:text-white transition-all relative"
          >
            <Bell className="w-4 h-4" />
            <span className="absolute top-1 left-1 bg-primary w-2 h-2 rounded-full pulse-glowing-indicator"></span>
          </button>

          <AnimatePresence>
            {showNotifications && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 10 }}
                className={`absolute ${dir === "rtl" ? "left-0" : "right-0"} mt-2 w-80 rounded-2xl glass-panel border border-border p-4 shadow-2xl z-50 text-right`}
              >
                <h4 className="font-bold text-sm text-white mb-3">{t.recentNotifications}</h4>
                {notifications.length === 0 ? (
                  <p className="py-6 text-center text-[11px] text-zinc-500">{t.noNotifications}</p>
                ) : (
                  <div className="space-y-3">
                    {notifications.map((n) => (
                      <div
                        key={n.id}
                        className="p-2.5 rounded-xl bg-zinc-950/50 hover:bg-zinc-900 border border-transparent hover:border-border transition-all cursor-pointer"
                      >
                        <p className="text-xs text-zinc-200 leading-relaxed text-right">{n.text}</p>
                        <span className="text-[10px] text-zinc-500 block mt-1 text-right">
                          {n.time}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {authenticated && (
          <button
            type="button"
            onClick={signOut}
            title={language === "ar" ? "تسجيل الخروج" : "Sign out"}
            aria-label={language === "ar" ? "تسجيل الخروج" : "Sign out"}
            className="p-2 rounded-xl bg-zinc-900/50 border border-border text-zinc-400 hover:text-rose-300 hover:border-rose-500/30 transition-colors"
          >
            <LogOut className="w-4 h-4" />
          </button>
        )}

        {/* User avatar menu */}
        <div
          className={`flex items-center gap-2.5 ${dir === "rtl" ? "border-r pr-4" : "border-l pl-4"} border-border cursor-pointer group`}
        >
          <div className="w-8 h-8 rounded-full overflow-hidden bg-primary/20 border border-primary/30 flex items-center justify-center text-white text-xs font-bold font-mono">
            MK
          </div>
          <div className="hidden sm:block text-right">
            <p className="text-xs font-bold text-white group-hover:text-zinc-200 transition-colors">
              {t.userTitle}
            </p>
            <p className="text-[10px] text-zinc-500">{t.userRole}</p>
          </div>
          <ChevronDown className="w-3.5 h-3.5 text-zinc-500 group-hover:text-zinc-300 transition-colors hidden sm:block" />
        </div>
      </div>
    </header>
  );
}
