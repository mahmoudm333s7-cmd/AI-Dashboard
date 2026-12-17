import { NextResponse } from "next/server";

import { demoMetrics } from "@/lib/demo-data";
import { DEMO_DISABLED_DETAIL, isDemoMode } from "@/lib/demo";

export const dynamic = "force-dynamic";

/** Synthetic post metrics. Mirrors the shape of `GET /social/metrics`. */
export function GET() {
  if (!isDemoMode()) {
    return NextResponse.json({ detail: DEMO_DISABLED_DETAIL }, { status: 404 });
  }
  return NextResponse.json(demoMetrics);
}
