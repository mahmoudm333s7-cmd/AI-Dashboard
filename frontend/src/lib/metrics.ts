/**
 * Pure metric helpers.
 *
 * Every number the UI shows is computed here from real records. Nothing in this
 * module invents a value: when an input is missing the result is `null` and the
 * UI renders a dash. Each metric also carries its sample size `n` so the screen
 * can say how much data a number is based on (plan section 4.6).
 */

export interface Metric {
  /** The computed value, or null when it cannot be computed from the data. */
  value: number | null;
  /** Sample size the value is based on. */
  n: number;
}

export interface MetricPost {
  platform: string;
  views: number;
  likes: number;
  comments: number;
  shares: number;
  sentiment: string;
  published_at: string;
}

export const EMPTY_METRIC: Metric = { value: null, n: 0 };

/** Total views across the given posts. */
export function totalViews(posts: readonly MetricPost[]): Metric {
  if (posts.length === 0) return EMPTY_METRIC;
  return { value: posts.reduce((sum, p) => sum + (p.views ?? 0), 0), n: posts.length };
}

/**
 * Engagement rate as a percentage: (likes + comments + shares) / views.
 * Posts with zero views are skipped, since the ratio is undefined for them.
 */
export function engagementRate(posts: readonly MetricPost[]): Metric {
  const usable = posts.filter((p) => (p.views ?? 0) > 0);
  if (usable.length === 0) return EMPTY_METRIC;
  const views = usable.reduce((sum, p) => sum + p.views, 0);
  const interactions = usable.reduce(
    (sum, p) => sum + (p.likes ?? 0) + (p.comments ?? 0) + (p.shares ?? 0),
    0,
  );
  return { value: (interactions / views) * 100, n: usable.length };
}

/** Comments plus shares, counted over all posts. */
export function interactionsTotal(posts: readonly MetricPost[]): Metric {
  if (posts.length === 0) return EMPTY_METRIC;
  return {
    value: posts.reduce((sum, p) => sum + (p.comments ?? 0) + (p.shares ?? 0), 0),
    n: posts.length,
  };
}

/** Share of posts whose recorded sentiment is "positive", as a percentage. */
export function positiveSentimentShare(posts: readonly MetricPost[]): Metric {
  const scored = posts.filter((p) => typeof p.sentiment === "string" && p.sentiment !== "");
  if (scored.length === 0) return EMPTY_METRIC;
  const positive = scored.filter((p) => p.sentiment.toLowerCase() === "positive").length;
  return { value: (positive / scored.length) * 100, n: scored.length };
}

export interface WeekdayPoint {
  /** Stable key: 0 = Saturday ... 6 = Friday (Arabic week order). */
  key: number;
  label: string;
  views: number;
  interaction: number;
}

const WEEKDAY_LABELS: Record<"ar" | "en", string[]> = {
  ar: ["السبت", "الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة"],
  en: ["Sat", "Sun", "Mon", "Tue", "Wed", "Thu", "Fri"],
};

/** Saturday-first index (0..6) for a Date. */
export function weekIndex(date: Date): number {
  // getDay(): 0 = Sunday ... 6 = Saturday
  return (date.getDay() + 1) % 7;
}

/**
 * Views and interactions grouped by the weekday a post was published on.
 * Only weekdays that actually have posts are returned, so the chart never shows
 * an invented zero for a day with no data.
 */
export function weekdaySeries(posts: readonly MetricPost[], language: "ar" | "en"): WeekdayPoint[] {
  const buckets = new Map<number, { views: number; interaction: number }>();
  for (const post of posts) {
    if (!post.published_at) continue;
    const parsed = new Date(post.published_at);
    if (Number.isNaN(parsed.getTime())) continue;
    const key = weekIndex(parsed);
    const bucket = buckets.get(key) ?? { views: 0, interaction: 0 };
    bucket.views += post.views ?? 0;
    bucket.interaction += (post.likes ?? 0) + (post.comments ?? 0) + (post.shares ?? 0);
    buckets.set(key, bucket);
  }

  return [...buckets.entries()]
    .sort(([a], [b]) => a - b)
    .map(([key, bucket]) => ({
      key,
      label: WEEKDAY_LABELS[language][key],
      views: bucket.views,
      interaction: bucket.interaction,
    }));
}

/** 148200 -> "148K", 1240000 -> "1.24M". Returns "—" for null. */
export function formatCompact(value: number | null): string {
  if (value === null || !Number.isFinite(value)) return "—";
  const abs = Math.abs(value);
  if (abs >= 1_000_000) return `${trimZeros(value / 1_000_000)}M`;
  if (abs >= 1_000) return `${trimZeros(value / 1_000)}K`;
  return String(Math.round(value));
}

/** Percentage with one decimal: 9.451 -> "9.5%". Returns "—" for null. */
export function formatPercent(value: number | null, fractionDigits = 1): string {
  if (value === null || !Number.isFinite(value)) return "—";
  return `${value.toFixed(fractionDigits)}%`;
}

/** Whole number with thousands separators. Returns "—" for null. */
export function formatInteger(value: number | null): string {
  if (value === null || !Number.isFinite(value)) return "—";
  return Math.round(value).toLocaleString("en-US");
}

function trimZeros(value: number): string {
  const fixed = value.toFixed(value >= 100 ? 0 : value >= 10 ? 1 : 2);
  return fixed.replace(/\.0+$/, "").replace(/(\.\d)0$/, "$1");
}
