import { NextResponse } from "next/server";

import { demoInsight } from "@/lib/demo-data";
import { DEMO_DISABLED_DETAIL, isDemoMode } from "@/lib/demo";

export const dynamic = "force-dynamic";

/** Synthetic insight fixture. Mirrors the shape of `GET /ai/insights`. */
export function GET() {
  if (!isDemoMode()) {
    return NextResponse.json({ detail: DEMO_DISABLED_DETAIL }, { status: 404 });
  }
  return NextResponse.json(demoInsight);
}
