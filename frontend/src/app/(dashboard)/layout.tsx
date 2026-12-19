"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { apiRequest } from "@/lib/api";
import { isDemoEnabled } from "@/lib/data";
import Sidebar from "@/components/Sidebar";
import Topbar from "@/components/Topbar";
import { useLanguage } from "@/lib/LanguageContext";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [accessChecked, setAccessChecked] = useState(false);
  const router = useRouter();
  const { dir, language } = useLanguage();

  useEffect(() => {
    let active = true;
    const verifyAccess = async () => {
      try {
        const user = await apiRequest<{ privacy_policy_version?: string | null; terms_version?: string | null }>("/auth/me");
        if (user.privacy_policy_version !== "2026-12-20-v1" || user.terms_version !== "2026-12-20-v1") {
          if (active) router.replace("/accept-policy");
          return;
        }
        if (active) setAccessChecked(true);
        return;
      } catch { /* Fall through to explicit demo access. */ }
      if (await isDemoEnabled()) {
        if (active) setAccessChecked(true);
        return;
      }
      if (active) {
        const next = window.location.pathname + window.location.search;
        router.replace(`/login?next=${encodeURIComponent(next)}`);
      }
    };
    void verifyAccess();
    return () => { active = false; };
  }, [router]);

  if (!accessChecked) {
    return <div className="min-h-screen bg-background flex flex-col items-center justify-center gap-4 text-sm text-slate-500">
      <div className="w-9 h-9 rounded-xl border border-primary/25 bg-primary/10 flex items-center justify-center text-primary animate-pulse">✳</div>
      <span>{language === "ar" ? "جارٍ التحقق من الجلسة..." : "Verifying your session..."}</span>
    </div>;
  }

  const paddingStyle = dir === "rtl"
    ? (sidebarCollapsed ? "md:pr-[76px] md:pl-0" : "md:pr-[256px] md:pl-0")
    : (sidebarCollapsed ? "md:pl-[76px] md:pr-0" : "md:pl-[256px] md:pr-0");

  return (
    <div className="min-h-screen bg-background relative bg-grid-pattern bg-radial-mesh" dir={dir}>
      <Sidebar onToggleCollapse={setSidebarCollapsed} />
      <div className={`min-h-screen flex flex-col transition-[padding] duration-300 ease-out pb-[76px] md:pb-0 ${paddingStyle}`}>
        <Topbar />
        <main className="flex-1 w-full max-w-[1600px] mx-auto px-4 py-6 sm:px-6 sm:py-8 lg:px-9 lg:py-9">
          {children}
        </main>
        <footer className="w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-9 pb-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-[10px] text-slate-500">
          <span>NextTake</span>
          <Link href="/privacy" className="hover:text-blue-400 underline underline-offset-2">{language === "ar" ? "سياسة الخصوصية" : "Privacy Policy"}</Link>
          <Link href="/terms" className="hover:text-blue-400 underline underline-offset-2">{language === "ar" ? "شروط الاستخدام" : "Terms of Service"}</Link>
          <a href="https://www.youtube.com/t/terms" target="_blank" rel="noreferrer" className="hover:text-blue-400 underline underline-offset-2">YouTube Terms</a>
        </footer>
      </div>
    </div>
  );
}
