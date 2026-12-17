"use client";

import React, { useEffect, useState } from "react";
import { FlaskConical } from "lucide-react";

import { isDemoEnabled } from "@/lib/data";
import { useLanguage } from "@/lib/LanguageContext";

/**
 * Persistent banner shown on every page while demo mode is on.
 *
 * Demo data is only allowed when the reader can tell it apart from real data,
 * so this banner is not dismissible. The flag is read from `/api/demo/status`
 * at runtime (not baked in at build time), so the same build works with
 * `DEMO_MODE=true` and `DEMO_MODE=false`.
 */
export default function DemoBanner() {
  const [enabled, setEnabled] = useState(false);
  const { language, dir } = useLanguage();

  useEffect(() => {
    let cancelled = false;
    void isDemoEnabled().then((value) => {
      if (!cancelled) setEnabled(value);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  if (!enabled) return null;

  return (
    <div
      role="status"
      dir={dir}
      className="flex items-center justify-center gap-2 border-b border-amber-500/30 bg-amber-500/10 px-4 py-2 text-center text-[11px] font-bold text-amber-300"
    >
      <FlaskConical className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>
        {language === "ar"
          ? "وضع البيانات التجريبية: كل رقم على هذه الشاشة بيانات اصطناعية وليس بيانات قناتك."
          : "Demo mode: every number on this screen is synthetic demo data, not your channel's data."}
      </span>
    </div>
  );
}
