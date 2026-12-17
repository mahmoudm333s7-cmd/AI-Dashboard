import { NextResponse } from "next/server";

import { isDemoMode } from "@/lib/demo";

export const dynamic = "force-dynamic";

/** Lets the browser know whether the explicit demo path is available. */
export function GET() {
  return NextResponse.json({ demoMode: isDemoMode() });
}
