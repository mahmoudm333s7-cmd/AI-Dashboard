"use client";

import React from "react";
import { AreaChart, Area, ResponsiveContainer } from "recharts";
import { ArrowUpRight, ArrowDownRight, Eye, Heart, MessageSquare, Share2 } from "lucide-react";
import { useLanguage } from "@/lib/LanguageContext";

interface KPI {
  title: string;
  value: string;
  change: string;
  isPositive: boolean;
  icon: any;
  chartData: { value: number }[];
  color: string;
  glow: string;
}

export default function DashboardKPIs() {
  const { t, dir } = useLanguage();

  const kpis: KPI[] = [
    {
      title: t.chartViews,
      value: "148.2K",
      change: "+18.4%",
      isPositive: true,
      icon: Eye,
      chartData: [
        { value: 12000 }, { value: 19000 }, { value: 15000 }, 
        { value: 28000 }, { value: 22000 }, { value: 34000 }, { value: 38200 }
      ],
      color: "#8b5cf6", // Violet
      glow: "rgba(139, 92, 246, 0.15)"
    },
    {
      title: dir === "rtl" ? "معدل التفاعل الإجمالي" : "Overall Engagement Rate",
      value: "9.45%",
      change: "+2.1%",
      isPositive: true,
      icon: Heart,
      chartData: [
        { value: 6.2 }, { value: 7.8 }, { value: 7.1 }, 
        { value: 8.5 }, { value: 8.9 }, { value: 9.1 }, { value: 9.45 }
      ],
      color: "#6366f1", // Indigo
      glow: "rgba(99, 102, 241, 0.15)"
    },
    {
      title: dir === "rtl" ? "التعليقات والمشاركات" : "Comments & Shares",
      value: "4,820",
      change: "-1.5%",
      isPositive: false,
      icon: MessageSquare,
      chartData: [
        { value: 4900 }, { value: 5100 }, { value: 4800 }, 
        { value: 4950 }, { value: 4700 }, { value: 4850 }, { value: 4820 }
      ],
      color: "#3b82f6", // Blue
      glow: "rgba(59, 130, 246, 0.15)"
    },
    {
      title: dir === "rtl" ? "المشاركة الإيجابية (Sentiment)" : "Positive Sentiment Share",
      value: "86%",
      change: "+4.0%",
      isPositive: true,
      icon: Share2,
      chartData: [
        { value: 78 }, { value: 81 }, { value: 80 }, 
        { value: 83 }, { value: 82 }, { value: 85 }, { value: 86 }
      ],
      color: "#10b981", // Emerald
      glow: "rgba(16, 185, 129, 0.15)"
    }
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5" dir={dir}>
      {kpis.map((kpi, idx) => {
        const Icon = kpi.icon;

        return (
          <div 
            key={idx}
            className={`rounded-2xl glass-panel glass-panel-interactive p-5 flex flex-col justify-between h-44 overflow-hidden relative group`}
            style={{ 
              borderLeft: dir === "rtl" ? `2px solid ${kpi.color}20` : undefined,
              borderRight: dir === "ltr" ? `2px solid ${kpi.color}20` : undefined
            }}
          >
            {/* Sparkline Canvas background */}
            <div className="absolute inset-0 top-16 -z-10 opacity-30 group-hover:opacity-40 transition-opacity">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={kpi.chartData}>
                  <defs>
                    <linearGradient id={`grad-${idx}`} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={kpi.color} stopOpacity={0.4}/>
                      <stop offset="95%" stopColor={kpi.color} stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <Area 
                    type="monotone" 
                    dataKey="value" 
                    stroke={kpi.color} 
                    strokeWidth={1.5}
                    fill={`url(#grad-${idx})`} 
                    dot={false}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            {/* Header: Icon & Title */}
            <div className="flex items-center justify-between">
              <span className="text-xs text-zinc-400 font-medium">{kpi.title}</span>
              <div 
                className="w-8 h-8 rounded-lg flex items-center justify-center text-zinc-300"
                style={{ backgroundColor: `${kpi.color}15`, border: `1px solid ${kpi.color}25` }}
              >
                <Icon className="w-4 h-4" style={{ color: kpi.color }} />
              </div>
            </div>

            {/* Content: Value & Changes */}
            <div className="mt-4 flex items-end justify-between z-10">
              <div>
                <span className="text-2xl font-bold text-white tracking-tight">{kpi.value}</span>
              </div>
              <div 
                className={`flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                  kpi.isPositive 
                    ? "bg-emerald-500/10 border border-emerald-500/20 text-emerald-400" 
                    : "bg-rose-500/10 border border-rose-500/20 text-rose-400"
                }`}
              >
                {kpi.isPositive ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
                <span>{kpi.change}</span>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

