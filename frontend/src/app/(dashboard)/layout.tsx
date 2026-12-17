"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { apiRequest } from "@/lib/api";
import { isDemoEnabled } from "@/lib/data";
import Sidebar from "@/components/Sidebar";
import Topbar from "@/components/Topbar";
import { useLanguage } from "@/lib/LanguageContext";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [accessChecked, setAccessChecked] = useState(false);
  const router = useRouter();

  useEffect(() => {
    let active = true;
    const verifyAccess = async () => {
      try {
        await apiRequest("/auth/me");
        if (active) setAccessChecked(true);
        return;
      } catch {
        // No valid cookie session; check demo access next.
      }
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
    return () => {
      active = false;
    };
  }, [router]);

  const { dir } = useLanguage();

  if (!accessChecked) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center text-sm text-zinc-400">
        Checking your session…
      </div>
    );
  }
  const paddingStyle = dir === "rtl"
    ? (sidebarCollapsed ? "md:pr-[72px] md:pl-0" : "md:pr-[240px] md:pl-0")
    : (sidebarCollapsed ? "md:pl-[72px] md:pr-0" : "md:pl-[240px] md:pr-0");

  return (
    <div className="min-h-screen bg-background relative bg-grid-pattern bg-radial-mesh" dir={dir}>
      {/* Sidebar */}
      <Sidebar onToggleCollapse={(collapsed) => setSidebarCollapsed(collapsed)} />

      {/* Main content body - slides based on sidebar width */}
      <div 
        className={`min-h-screen flex flex-col transition-all duration-400 ease-[cubic-bezier(0.16,1,0.3,1)] ${paddingStyle}`}
      >
        {/* Topbar */}
        <Topbar />

        {/* Viewport content */}
        <main className="flex-1 p-6 md:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}

