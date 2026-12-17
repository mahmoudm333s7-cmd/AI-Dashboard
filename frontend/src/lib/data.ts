/**
 * Client-side data access.
 *
 * One place decides between the real backend and the explicit demo path, so no
 * page can silently fall back to fake data. In demo mode the request goes to
 * `/api/demo/*`; otherwise it goes to the FastAPI backend and any failure
 * surfaces as an `ApiError` the page must render.
 */
import {
  apiRequest,
  ApiError,
  type AnalyticsInsight,
  type PostMetric,
  type SocialConnection,
} from "./api";

export type DataSource = "live" | "demo";

export interface Loaded<T> {
  data: T;
  source: DataSource;
}

let cachedDemoStatus: boolean | null = null;

export async function isDemoEnabled(): Promise<boolean> {
  if (cachedDemoStatus !== null) return cachedDemoStatus;
  try {
    const response = await fetch("/api/demo/status", { cache: "no-store" });
    const body: unknown = response.ok ? await response.json() : null;
    cachedDemoStatus =
      !!body && typeof body === "object" && (body as { demoMode?: unknown }).demoMode === true;
  } catch {
    cachedDemoStatus = false;
  }
  return cachedDemoStatus;
}

async function demoRequest<T>(endpoint: string): Promise<T> {
  const response = await fetch(endpoint, { cache: "no-store" });
  if (!response.ok) {
    throw new ApiError("The demo data endpoint is unavailable.", {
      status: response.status,
      endpoint,
    });
  }
  return (await response.json()) as T;
}

async function load<T>(liveEndpoint: string, demoEndpoint: string): Promise<Loaded<T>> {
  if (await isDemoEnabled()) {
    return { data: await demoRequest<T>(demoEndpoint), source: "demo" };
  }
  return { data: await apiRequest<T>(liveEndpoint), source: "live" };
}

export function loadMetrics(): Promise<Loaded<PostMetric[]>> {
  return load<PostMetric[]>("/social/metrics", "/api/demo/metrics");
}

export function loadConnections(): Promise<Loaded<SocialConnection[]>> {
  return load<SocialConnection[]>("/social/connections", "/api/demo/connections");
}

export function loadInsight(platform: string): Promise<Loaded<AnalyticsInsight>> {
  const query = `?platform=${encodeURIComponent(platform)}`;
  return load<AnalyticsInsight>(`/ai/insights${query}`, `/api/demo/insights${query}`);
}
