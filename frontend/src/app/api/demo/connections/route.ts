import { NextResponse } from "next/server";

import { demoConnections } from "@/lib/demo-data";
import { DEMO_DISABLED_DETAIL, isDemoMode } from "@/lib/demo";

export const dynamic = "force-dynamic";

/** Synthetic connections. Mirrors the shape of `GET /social/connections`. */
export function GET() {
  if (!isDemoMode()) {
    return NextResponse.json({ detail: DEMO_DISABLED_DETAIL }, { status: 404 });
  }
  return NextResponse.json(demoConnections);
}
