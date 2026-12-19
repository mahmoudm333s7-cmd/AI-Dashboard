"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  LayoutDashboard, BarChart3, PenTool, MessageSquare, Settings, Share2,
  ChevronLeft, ChevronRight, Activity, CheckSquare, PlayCircle, PanelLeftClose,
} from "lucide-react";
import { useLanguage } from "@/lib/LanguageContext";

interface SidebarProps { onToggleCollapse?: (collapsed: boolean) => void; }

export default function Sidebar({ onToggleCollapse }: SidebarProps) {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const pathname = usePathname();
  const { t, dir, language } = useLanguage();

  const toggleCollapse = () => {
    const next = !isCollapsed;
    setIsCollapsed(next);
    onToggleCollapse?.(next);
  };

  const navItems = [
    { name: t.navHome, path: "/dashboard", icon: LayoutDashboard, section: language === "ar" ? "الرئيسية" : "WORKSPACE" },
    { name: t.navAnalytics, path: "/analytics", icon: BarChart3 },
    { name: language === "ar" ? "قنوات YouTube" : "YouTube Channels", path: "/youtube", icon: PlayCircle },
    { name: t.navStudio, path: "/content", icon: PenTool, section: language === "ar" ? "الأدوات" : "TOOLS" },
    { name: t.navAssistant, path: "/assistant", icon: MessageSquare },
    { name: t.navIntegrations, path: "/integrations", icon: Share2, section: language === "ar" ? "الإعدادات" : "PREFERENCES" },
    { name: t.navTasks, path: "/tasks", icon: CheckSquare },
    { name: t.navSettings, path: "/settings", icon: Settings },
  ];

  const sidebarPos = dir === "rtl" ? "right-0 border-l" : "left-0 border-r";
  const active = (path: string) => pathname === path || (path === "/youtube" && pathname.startsWith("/youtube"));

  return (
    <motion.aside
      animate={{ width: isCollapsed ? 76 : 256 }}
      transition={{ duration: .28, ease: [0.2, 0.8, 0.2, 1] }}
      className={`hidden md:flex flex-col h-screen fixed ${sidebarPos} top-0 z-30 border-border/80 bg-[#0b1119]/95 backdrop-blur-2xl`}
      dir={dir}
    >
      <div className="h-[76px] px-5 flex items-center justify-between border-b border-white/[0.06]">
        <Link href="/dashboard" className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-[#3B82F6]/10 border border-[#3B82F6]/20 flex items-center justify-center text-[#3B82F6] shrink-0">
            <Activity size={19} strokeWidth={2.2} />
          </div>
          <AnimatePresence>
            {!isCollapsed && (
              <motion.div initial={{ opacity: 0, x: dir === "rtl" ? 8 : -8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} className="min-w-0">
                <p className="text-[13px] font-bold tracking-[.12em] text-slate-100 truncate">NEXT<span className="text-[#3B82F6]">TAKE</span></p>
                <p className="text-[9px] tracking-[.16em] text-slate-500 mt-0.5">{language === "ar" ? "منصة التحليلات" : "SOCIAL INTELLIGENCE"}</p>
              </motion.div>
            )}
          </AnimatePresence>
        </Link>
        {!isCollapsed && (
          <button onClick={toggleCollapse} aria-label={language === "ar" ? "طي القائمة" : "Collapse sidebar"} className="p-1.5 rounded-lg text-slate-500 hover:text-slate-200 hover:bg-white/[0.06] transition-colors">
            {dir === "rtl" ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
          </button>
        )}
      </div>

      <div className="px-3 pt-7 pb-3 flex-1 overflow-y-auto">
        {!isCollapsed && <p className={`px-3 mb-3 text-[9px] font-semibold tracking-[.2em] text-slate-600 ${dir === "rtl" ? "text-right" : "text-left"}`}>{language === "ar" ? "مساحة العمل" : "YOUR WORKSPACE"}</p>}
        <nav className="space-y-1">
          {navItems.map((item) => {
            const selected = active(item.path);
            const Icon = item.icon;
            return (
              <React.Fragment key={item.path}>
                {item.section && item.path !== "/dashboard" && !isCollapsed && (
                  <p className={`px-3 pt-6 pb-2 text-[9px] font-semibold tracking-[.2em] text-slate-600 ${dir === "rtl" ? "text-right" : "text-left"}`}>{item.section}</p>
                )}
                <Link href={item.path} title={isCollapsed ? item.name : undefined} aria-current={selected ? "page" : undefined}
                  className={`group relative flex items-center gap-3 px-3 py-3 rounded-xl text-[12px] font-medium transition-all duration-200 ${selected ? "text-[#93C5FD] bg-[#3B82F6]/[0.09]" : "text-slate-400 hover:text-slate-100 hover:bg-white/[0.045]"} ${isCollapsed ? "justify-center" : ""}`}>
                  {selected && <motion.span layoutId="sidebar-active" className={`absolute top-2 bottom-2 w-[3px] rounded-full bg-[#3B82F6] shadow-[0_0_12px_rgba(59,130,246,.7)] ${dir === "rtl" ? "right-0" : "left-0"}`} />}
                  <Icon size={18} strokeWidth={selected ? 2.2 : 1.8} className={selected ? "text-[#3B82F6]" : "text-slate-500 group-hover:text-slate-300"} />
                  {!isCollapsed && <span className="truncate">{item.name}</span>}
                  {selected && !isCollapsed && <span className={`ml-auto w-1.5 h-1.5 rounded-full bg-[#3B82F6] ${dir === "rtl" ? "mr-auto ml-0" : ""}`} />}
                </Link>
              </React.Fragment>
            );
          })}
        </nav>
      </div>

      <div className="p-3 border-t border-white/[0.06]">
        <div className={`rounded-xl border border-white/[0.06] bg-white/[0.025] p-3 flex items-center gap-2.5 ${isCollapsed ? "justify-center" : ""}`}>
          <span className="relative flex w-2 h-2 shrink-0"><span className="absolute inset-0 rounded-full bg-emerald-400/50 animate-ping" /><span className="relative w-2 h-2 rounded-full bg-emerald-400" /></span>
          {!isCollapsed && <div className="min-w-0"><p className="text-[10px] font-medium text-slate-300">{language === "ar" ? "مساحة العمل نشطة" : "Workspace active"}</p><p className="text-[9px] text-slate-600 mt-0.5">{language === "ar" ? "جاهز للتحليل" : "Ready for insights"}</p></div>}
          {isCollapsed && <button onClick={toggleCollapse} aria-label="Expand sidebar" className="absolute bottom-5 opacity-0" />}
        </div>
        {isCollapsed && <button onClick={toggleCollapse} aria-label="Expand sidebar" className="w-full mt-2 py-2 flex justify-center rounded-lg text-slate-500 hover:text-white hover:bg-white/5"><ChevronRight size={16} /></button>}
        {!isCollapsed && <button onClick={toggleCollapse} className="w-full mt-2 py-2 flex items-center justify-center gap-2 rounded-lg text-[10px] text-slate-600 hover:text-slate-300 hover:bg-white/[0.04] transition-colors"><PanelLeftClose size={14} />{language === "ar" ? "تصغير القائمة" : "Collapse navigation"}</button>}
      </div>
    </motion.aside>
  );
}
