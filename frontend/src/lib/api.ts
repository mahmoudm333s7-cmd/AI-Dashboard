/** Thin HTTP client for the FastAPI backend. Browser auth uses HttpOnly cookies. */

export const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000/api/v1";

export interface ApiErrorOptions {
  status?: number | null;
  endpoint: string;
  detail?: string;
}

export class ApiError extends Error {
  readonly status: number | null;
  readonly endpoint: string;
  constructor(message: string, { status = null, endpoint, detail }: ApiErrorOptions) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.endpoint = endpoint;
    if (detail) this.cause = detail;
  }
  get isNetworkError(): boolean { return this.status === null; }
}


export interface PostMetric {
  id: number;
  platform: string;
  post_id: string;
  title: string;
  content_snippet: string;
  views: number;
  likes: number;
  comments: number;
  shares: number;
  sentiment: string;
  published_at: string;
  synced_at: string;
}

export interface SocialConnection {
  id: number;
  platform: string;
  account_name: string;
  account_avatar: string;
  connected_at: string;
}

export interface AIMemory {
  id: number;
  key: string;
  value: string;
  updated_at: string;
}

export interface AnalyticsInsight {
  why_successful: string;
  why_failed: string;
  what_to_publish_next: string;
  suggested_hashtags: string[];
  optimal_posting_time: string;
}

let csrfTokenCache: string | null = null;

export function getAuthToken(): string | null {
  if (typeof window !== "undefined") localStorage.removeItem("saas_auth_token");
  return null;
}
export function setAuthToken(_token: string): void {
  if (typeof window !== "undefined") localStorage.removeItem("saas_auth_token");
}
export function clearAuthToken(): void {
  csrfTokenCache = null;
  if (typeof window !== "undefined") localStorage.removeItem("saas_auth_token");
}

function readCsrfCookie(): string | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie.match(/(?:^|; )csrf_token=([^;]*)/);
  return match ? decodeURIComponent(match[1]) : null;
}

async function resolveCsrfToken(): Promise<string | null> {
  if (csrfTokenCache) return csrfTokenCache;
  const readableCookie = readCsrfCookie();
  if (readableCookie) {
    csrfTokenCache = readableCookie;
    return readableCookie;
  }
  try {
    const response = await fetch(`${API_BASE_URL}/auth/csrf`, { credentials: "include" });
    if (!response.ok) return null;
    const payload = (await response.json()) as { csrf_token?: string | null };
    csrfTokenCache = payload.csrf_token ?? null;
    return csrfTokenCache;
  } catch {
    return null;
  }
}

function errorMessageFor(status: number, detail?: string): string {
  if (detail) return detail;
  if (status === 401) return "Your session expired. Sign in again.";
  if (status === 404) return "Nothing found for this request.";
  if (status >= 500) return `The server failed this request (HTTP ${status}).`;
  return `The request failed (HTTP ${status}).`;
}

export async function apiRequest<T = unknown>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const method = (options.method ?? "GET").toUpperCase();
  const headers = new Headers(options.headers);
  if (!headers.has("Content-Type") && !(options.body instanceof FormData)) headers.set("Content-Type", "application/json");
  const csrf = !["GET", "HEAD", "OPTIONS"].includes(method) ? await resolveCsrfToken() : null;
  if (csrf) headers.set("X-CSRF-Token", csrf);

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options, method, headers, credentials: "include",
    });
  } catch {
    throw new ApiError("Cannot reach the API server. Start the backend (see README) and try again.", { status: null, endpoint });
  }
  if (!response.ok) {
    let detail: string | undefined;
    try {
      const body: unknown = await response.json();
      if (body && typeof body === "object" && "detail" in body) {
        const raw = (body as { detail: unknown }).detail;
        if (typeof raw === "string") detail = raw;
      }
    } catch { /* Non-JSON error body. */ }
    throw new ApiError(errorMessageFor(response.status, detail), { status: response.status, endpoint, detail });
  }
  const payload = (await response.json()) as T & { csrf_token?: string };
  if (payload && typeof payload === "object" && typeof payload.csrf_token === "string") {
    csrfTokenCache = payload.csrf_token;
  }
  return payload;
}

export interface YouTubeOAuthConnection {
  id: number;
  platform: "youtube";
  external_account_id: string;
  account_name: string | null;
  account_avatar: string | null;
  status: "active" | "limited_session" | string;
  has_refresh_token: boolean;
  granted_scopes: string[];
  connected_at: string;
  token_expires_at: string | null;
  channel_created_at: string | null;
  last_synced_at: string | null;
}

export function listYouTubeOAuthConnections(): Promise<YouTubeOAuthConnection[]> {
  return apiRequest<YouTubeOAuthConnection[]>("/oauth/youtube/connections");
}

export function startYouTubeOAuth(): Promise<{
  authorization_url: string;
  expires_in: number;
  scopes: string[];
}> {
  return apiRequest<{ authorization_url: string; expires_in: number; scopes: string[] }>("/oauth/youtube/authorize", { method: "POST" });
}

export function disconnectYouTubeOAuth(connectionId: number): Promise<{
  status: string;
  provider_revocation: string;
  message: string;
}> {
  return apiRequest<{ status: string; provider_revocation: string; message: string }>(`/oauth/youtube/connections/${connectionId}`, { method: "DELETE" });
}


export interface YouTubeDailyGrowthPoint {
  date: string;
  views: number | null;
  subscribers_gained: number | null;
  subscribers_lost: number | null;
  net_subscribers?: number | null;
  cumulative_net_subscriber_change?: number | null;
}

export interface YouTubeMonthlyGrowthPoint {
  month: string;
  views: number | null;
  subscribers_gained: number | null;
  subscribers_lost: number | null;
  net_subscribers: number | null;
}

export interface YouTubeGrowthResponse {
  connection_id: number;
  report_timezone: string;
  sample_days: number;
  earliest_available_date: string | null;
  latest_available_date: string | null;
  daily: YouTubeDailyGrowthPoint[];
  monthly: YouTubeMonthlyGrowthPoint[];
  derived_metrics_approved?: boolean;
  note: string;
}

export interface YouTubeAnalyticsCapabilities {
  derived_metrics_approved: boolean;
  report_timezone: string;
}

export function getYouTubeAnalyticsCapabilities(): Promise<YouTubeAnalyticsCapabilities> {
  return apiRequest<YouTubeAnalyticsCapabilities>("/youtube/analytics/capabilities");
}

export interface YouTubeTopVideo {
  video_id: string;
  title: string | null;
  thumbnail_url: string | null;
  views: number | null;
  likes: number | null;
  comments: number | null;
  fetched_at: string;
}

export async function syncYouTubeAnalytics(
  connectionId: number,
  startDate: string,
  endDate: string,
): Promise<{ status: string; daily_rows_upserted: number; video_rows_upserted: number }> {
  const query = new URLSearchParams({ start_date: startDate, end_date: endDate });
  return apiRequest<{ status: string; daily_rows_upserted: number; video_rows_upserted: number }>(
    `/youtube/analytics/${connectionId}/sync?${query.toString()}`,
    { method: "POST" },
  );
}

export function getYouTubeGrowth(
  connectionId: number,
  startDate?: string,
  endDate?: string,
): Promise<YouTubeGrowthResponse> {
  const query = new URLSearchParams();
  if (startDate) query.set("start_date", startDate);
  if (endDate) query.set("end_date", endDate);
  const queryString = query.toString();
  const suffix = queryString ? `?${queryString}` : "";
  return apiRequest<YouTubeGrowthResponse>(
    `/youtube/analytics/${connectionId}/growth${suffix}`,
  );
}

export function getYouTubeTopVideos(
  connectionId: number,
  startDate: string,
  endDate: string,
): Promise<{ count: number; videos: YouTubeTopVideo[] }> {
  const query = new URLSearchParams({ start_date: startDate, end_date: endDate });
  return apiRequest<{ count: number; videos: YouTubeTopVideo[] }>(
    `/youtube/analytics/${connectionId}/top-videos?${query.toString()}`,
  );
}


export interface DescriptiveStatistics {
  sample_size: number;
  average: number | null;
  median: number | null;
  standard_deviation: number | null;
  variance: number | null;
  q1: number | null;
  q3: number | null;
  iqr: number | null;
  coefficient_of_variation: number | null;
  trimmed_average: number | null;
  outliers: number[];
}

export interface YouTubeVideoStatistics {
  connection_id: number;
  period_start: string;
  period_end: string;
  sample_size: number;
  sample_scope: string;
  views: DescriptiveStatistics;
  likes: DescriptiveStatistics;
  comments: DescriptiveStatistics;
  public_engagement_rate: DescriptiveStatistics;
  note: string;
}

export function getYouTubeVideoStatistics(
  connectionId: number,
  startDate: string,
  endDate: string,
): Promise<YouTubeVideoStatistics> {
  const query = new URLSearchParams({ start_date: startDate, end_date: endDate });
  return apiRequest<YouTubeVideoStatistics>(
    `/youtube/analytics/${connectionId}/statistics?${query.toString()}`,
  );
}


export interface YouTubeAIInsightRecord {
  id: number;
  period_start: string;
  period_end: string;
  provider: string;
  model: string;
  generated_at: string;
  source_facts: Record<string, unknown>;
  insight: AnalyticsInsight;
  notice?: string;
}

export function getSavedYouTubeAIInsight(
  connectionId: number,
  startDate: string,
  endDate: string,
): Promise<YouTubeAIInsightRecord> {
  const query = new URLSearchParams({ start_date: startDate, end_date: endDate });
  return apiRequest<YouTubeAIInsightRecord>(
    `/youtube/analytics/${connectionId}/insights?${query.toString()}`,
  );
}

export function generateYouTubeAIInsight(
  connectionId: number,
  startDate: string,
  endDate: string,
): Promise<YouTubeAIInsightRecord> {
  const query = new URLSearchParams({ start_date: startDate, end_date: endDate });
  return apiRequest<YouTubeAIInsightRecord>(
    `/youtube/analytics/${connectionId}/insights/generate?${query.toString()}`,
    { method: "POST" },
  );
}
