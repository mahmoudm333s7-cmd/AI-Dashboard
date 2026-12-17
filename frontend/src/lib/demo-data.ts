/**
 * Synthetic data for the explicit demo path (`/api/demo/*`).
 *
 * Nothing here is real. Every title and account name is prefixed with "DEMO —"
 * so a screenshot can never be mistaken for real analytics, and the UI shows a
 * persistent banner whenever demo mode is on.
 */
import type { AnalyticsInsight, PostMetric, SocialConnection } from "./api";

export const DEMO_NOTICE = "Synthetic data generated for the demo mode of this dashboard.";

export const demoConnections: SocialConnection[] = [
  {
    id: 9001,
    platform: "youtube",
    account_name: "DEMO — Channel (not a real account)",
    account_avatar: "",
    connected_at: "2026-12-01T09:00:00Z",
  },
];

export const demoMetrics: PostMetric[] = [
  {
    id: 9001,
    platform: "youtube",
    post_id: "demo-1",
    title: "DEMO — How I plan a week of videos in one hour",
    content_snippet: "Synthetic demo record. Not a real video.",
    views: 4210,
    likes: 310,
    comments: 42,
    shares: 18,
    sentiment: "positive",
    published_at: "2026-12-12T09:00:00Z",
    synced_at: "2026-12-12T09:00:00Z",
  },
  {
    id: 9002,
    platform: "youtube",
    post_id: "demo-2",
    title: "DEMO — The editing setup I actually use",
    content_snippet: "Synthetic demo record. Not a real video.",
    views: 1180,
    likes: 74,
    comments: 9,
    shares: 4,
    sentiment: "neutral",
    published_at: "2026-12-13T09:00:00Z",
    synced_at: "2026-12-13T09:00:00Z",
  },
  {
    id: 9003,
    platform: "youtube",
    post_id: "demo-3",
    title: "DEMO — Why my last upload flopped",
    content_snippet: "Synthetic demo record. Not a real video.",
    views: 640,
    likes: 51,
    comments: 14,
    shares: 2,
    sentiment: "negative",
    published_at: "2026-12-14T09:00:00Z",
    synced_at: "2026-12-14T09:00:00Z",
  },
  {
    id: 9004,
    platform: "youtube",
    post_id: "demo-4",
    title: "DEMO — 3 hooks that keep viewers past 30 seconds",
    content_snippet: "Synthetic demo record. Not a real video.",
    views: 8360,
    likes: 720,
    comments: 96,
    shares: 61,
    sentiment: "positive",
    published_at: "2026-12-15T09:00:00Z",
    synced_at: "2026-12-15T09:00:00Z",
  },
  {
    id: 9005,
    platform: "youtube",
    post_id: "demo-5",
    title: "DEMO — Answering the question I get every week",
    content_snippet: "Synthetic demo record. Not a real video.",
    views: 2050,
    likes: 168,
    comments: 23,
    shares: 11,
    sentiment: "positive",
    published_at: "2026-12-16T09:00:00Z",
    synced_at: "2026-12-16T09:00:00Z",
  },
];

export const demoInsight: AnalyticsInsight = {
  why_successful:
    "DEMO — Two synthetic uploads published on Tuesday drew most of the demo views. This text is a fixture, not a model output.",
  why_failed:
    "DEMO — The synthetic upload about a failed video has the lowest view count in this fixture.",
  what_to_publish_next:
    "DEMO — A fixture suggestion. Real suggestions arrive with the AI layer in Phase 5.",
  suggested_hashtags: ["demo", "fixture"],
  optimal_posting_time: "DEMO — not computed",
};
