/**
 * Demo mode flag.
 *
 * Server-side only: read `DEMO_MODE` from the environment. Client code must ask
 * `/api/demo/status` instead, so the value is never guessed in the browser.
 */
export function isDemoMode(): boolean {
  return process.env.DEMO_MODE === "true";
}

export const DEMO_DISABLED_DETAIL =
  "Demo mode is off. Set DEMO_MODE=true in frontend/.env.local to enable the demo data path.";
