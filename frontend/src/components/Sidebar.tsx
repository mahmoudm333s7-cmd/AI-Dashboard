"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  LayoutDashboard,
  BarChart3,
  PenTool,
  MessageSquare,
  Settings,
  Share2,
  ChevronLeft,
  ChevronRight,
  Zap,
  CheckSquare,
} from "lucide-react";
import { useLanguage } from "@/lib/LanguageContext";

interface SidebarProps {
  onToggleCollapse?: (collapsed: boolean) => void;
}

export default function Sidebar({ onToggleCollapse }: SidebarProps) {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const pathname = usePathname();
  const { t, dir } = useLanguage();

  const toggleCollapse = () => {
    const nextState = !isCollapsed;
    setIsCollapsed(nextState);
    if (onToggleCollapse) {
      onToggleCollapse(nextState);
    }
  };

  const navItems = [
    { name: t.navHome, path: "/dashboard", icon: LayoutDashboard },
    { name: t.navAnalytics, path: "/analytics", icon: BarChart3 },
    { name: t.navStudio, path: "/content", icon: PenTool },
    { name: t.navAssistant, path: "/assistant", icon: MessageSquare },
    { name: t.navIntegrations, path: "/integrations", icon: Share2 },
    { name: t.navTasks, path: "/tasks", icon: CheckSquare },
    { name: t.navSettings, path: "/settings", icon: Settings },
  ];

  const sidebarPos = dir === "rtl" ? "right-0 border-l" : "left-0 border-r";

  return (
    <motion.div
      animate={{ width: isCollapsed ? 72 : 240 }}
      transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
      className={`hidden md:flex flex-col h-screen fixed ${sidebarPos} top-0 border-border glass-panel z-30`}
      dir={dir}
    >
      {/* Brand Header */}
      <div className="flex items-center justify-between p-4 border-b border-border h-16">
        <AnimatePresence mode="wait">
          {!isCollapsed ? (
            <motion.div
              initial={{ opacity: 0, x: dir === "rtl" ? 10 : -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: dir === "rtl" ? 10 : -10 }}
              className="flex min-w-0 items-center gap-2 font-bold text-sm text-white"
            >
              <div className="p-1.5 rounded-lg bg-primary/20 border border-primary/30 flex items-center justify-center text-primary shrink-0">
                <Zap className="w-4 h-4 pulse-glowing-indicator" />
              </div>
              <span className="min-w-0 truncate tracking-wide bg-gradient-to-l from-white via-zinc-200 to-zinc-400 bg-clip-text text-transparent font-extrabold">
                {t.brandName}
              </span>
            </motion.div>
          ) : (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="w-full flex justify-center text-primary"
            >
              <Zap className="w-6 h-6 pulse-glowing-indicator" />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Collapse Button */}
        {!isCollapsed && (
          <button
            onClick={toggleCollapse}
            className="p-1 rounded-md hover:bg-zinc-800 border border-transparent hover:border-border text-zinc-400 hover:text-white transition-all"
          >
            {dir === "rtl" ? (
              <ChevronRight className="w-4 h-4" />
            ) : (
              <ChevronLeft className="w-4 h-4" />
            )}
          </button>
        )}
      </div>

      {/* Navigation Items */}
      <div className="flex-1 py-6 px-3 space-y-1.5 overflow-y-auto">
        {navItems.map((item) => {
          const isActive = pathname === item.path;
          const Icon = item.icon;

          return (
            <Link key={item.path} href={item.path}>
              <div
                className={`relative flex items-center gap-3 px-3 py-2.5 rounded-xl cursor-pointer transition-all group ${
                  isActive
                    ? "text-white font-medium"
                    : "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900/50"
                }`}
              >
                {/* Active Indicator Glow */}
                {isActive && (
                  <motion.div
                    layoutId="active-nav-glow"
                    className="absolute inset-0 bg-primary/10 rounded-xl border border-primary/20 -z-10"
                    transition={{ type: "spring", stiffness: 380, damping: 30 }}
                  />
                )}

                <Icon
                  className={`w-5 h-5 transition-transform group-hover:scale-105 shrink-0 ${
                    isActive ? "text-primary" : "text-zinc-400 group-hover:text-zinc-300"
                  }`}
                />

                <AnimatePresence mode="wait">
                  {!isCollapsed && (
                    <motion.span
                      initial={{ opacity: 0, x: dir === "rtl" ? 10 : -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: dir === "rtl" ? 10 : -10 }}
                      className="text-xs select-none truncate"
                    >
                      {item.name}
                    </motion.span>
                  )}
                </AnimatePresence>
              </div>
            </Link>
          );
        })}
      </div>

      {/* Collapsed Restore Button */}
      {isCollapsed && (
        <div className="p-4 border-t border-border flex justify-center">
          <button
            onClick={toggleCollapse}
            className="p-1.5 rounded-md hover:bg-zinc-800 border border-border text-zinc-400 hover:text-white transition-all"
          >
            {dir === "rtl" ? (
              <ChevronLeft className="w-4 h-4" />
            ) : (
              <ChevronRight className="w-4 h-4" />
            )}
          </button>
        </div>
      )}
    </motion.div>
  );
}
