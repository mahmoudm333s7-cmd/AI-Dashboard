"use client";

import React from "react";
import { Area, AreaChart, ResponsiveContainer } from "recharts";
import { Eye, Heart, MessageSquare, Share2 } from "lucide-react";

import type { PostMetric } from "@/lib/api";
import { useLanguage } from "@/lib/LanguageContext";
import {
  engagementRate,
  formatCompact,
  formatInteger,
  formatPercent,
  interactionsTotal,
  positiveSentimentShare,
  totalViews,
  weekdaySeries,
  type Metric,
} from "@/lib/metrics";

interface DashboardKPIsProps {
  /** Real records, or null while loading / after a failed request. */
  posts: PostMetric[] | null;
  loading?: boolean;
}

export default function DashboardKPIs({ posts, loading = false }: DashboardKPIsProps) {
  const { t, dir, language } = useLanguage();

  const rows = posts ?? [];
  const hasData = rows.length > 0;
  const series = hasData ? weekdaySeries(rows, language) : [];

  const cards: {
    title: string;
    metric: Metric;
    format: (value: number | null) => string;
    icon: typeof Eye;
    color: string;
  }[] = [
    {
      title: t.kpiTotalViews,
      metric: hasData ? totalViews(rows) : { value: null, n: 0 },
      format: formatCompact,
      icon: Eye,
      color: "#8b5cf6",
    },
    {
      title: t.kpiEngagement,
      metric: hasData ? engagementRate(rows) : { value: null, n: 0 },
      format: (value) => formatPercent(value),
      icon: Heart,
      color: "#6366f1",
    },
    {
      title: t.kpiCommentsShares,
      metric: hasData ? interactionsTotal(rows) : { value: null, n: 0 },
      format: formatInteger,
      icon: MessageSquare,
      color: "#3b82f6",
    },
    {
      title: t.kpiPositiveShare,
      metric: hasData ? positiveSentimentShare(rows) : { value: null, n: 0 },
      format: (value) => formatPercent(value, 0),
      icon: Share2,
      color: "#10b981",
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5" dir={dir}>
      {cards.map((card, index) => {
        const Icon = card.icon;
        const value = loading ? "…" : card.format(card.metric.value);

        return (
          <div
            key={card.title}
            className="rounded-2xl glass-panel glass-panel-interactive p-5 flex flex-col justify-between h-44 overflow-hidden relative group"
            style={{
              borderInlineStart: `2px solid ${card.color}20`,
            }}
          >
            {series.length >= 2 && (
              <div className="absolute inset-0 top-16 -z-10 opacity-30 group-hover:opacity-40 transition-opacity">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={series}>
                    <defs>
                      <linearGradient id={`kpi-grad-${index}`} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={card.color} stopOpacity={0.4} />
                        <stop offset="95%" stopColor={card.color} stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <Area
                      type="monotone"
                      dataKey="views"
                      stroke={card.color}
                      strokeWidth={1.5}
                      fill={`url(#kpi-grad-${index})`}
                      dot={false}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}

            <div className="flex items-center justify-between">
              <span className="text-xs text-zinc-400 font-medium">{card.title}</span>
              <div
                className="w-8 h-8 rounded-lg flex items-center justify-center text-zinc-300"
                style={{ backgroundColor: `${card.color}15`, border: `1px solid ${card.color}25` }}
              >
                <Icon className="w-4 h-4" style={{ color: card.color }} aria-hidden="true" />
              </div>
            </div>

            <div className="mt-4 flex items-end justify-between z-10">
              <span className="text-2xl font-bold text-white tracking-tight tabular-nums">
                {value}
              </span>
              <span className="text-[10px] text-zinc-500 font-mono">
                {card.metric.n > 0 ? `${t.kpiSampleSize} ${card.metric.n}` : t.kpiNoSample}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
