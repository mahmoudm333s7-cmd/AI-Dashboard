"use client";

import React, { useState } from "react";
import Sidebar from "@/components/Sidebar";
import Topbar from "@/components/Topbar";
import { useLanguage } from "@/lib/LanguageContext";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const { dir } = useLanguage();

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

