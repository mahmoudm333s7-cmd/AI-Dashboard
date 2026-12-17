import { describe, expect, it } from "vitest";
import {
  engagementRate,
  formatCompact,
  formatInteger,
  formatPercent,
  interactionsTotal,
  positiveSentimentShare,
  totalViews,
  weekIndex,
  weekdaySeries,
  type MetricPost,
} from "./metrics";

function post(overrides: Partial<MetricPost> = {}): MetricPost {
  return {
    platform: "youtube",
    views: 100,
    likes: 10,
    comments: 2,
    shares: 1,
    sentiment: "positive",
    published_at: "2026-12-14T10:00:00Z",
    ...overrides,
  };
}

describe("totalViews", () => {
  it("is null with no posts", () => {
    expect(totalViews([])).toEqual({ value: null, n: 0 });
  });

  it("sums views and reports the sample size", () => {
    expect(totalViews([post({ views: 100 }), post({ views: 250 })])).toEqual({
      value: 350,
      n: 2,
    });
  });

  it("counts zero views as real data, not as missing", () => {
    expect(totalViews([post({ views: 0 })])).toEqual({ value: 0, n: 1 });
  });
});

describe("engagementRate", () => {
  it("is null when every post has zero views", () => {
    expect(engagementRate([post({ views: 0 })])).toEqual({ value: null, n: 0 });
  });

  it("divides interactions by views and skips zero-view posts", () => {
    const result = engagementRate([
      post({ views: 100, likes: 10, comments: 5, shares: 5 }),
      post({ views: 0, likes: 99, comments: 99, shares: 99 }),
    ]);
    expect(result).toEqual({ value: 20, n: 1 });
  });
});

describe("interactionsTotal", () => {
  it("adds comments and shares only", () => {
    expect(interactionsTotal([post({ likes: 50, comments: 2, shares: 3 })])).toEqual({
      value: 5,
      n: 1,
    });
  });
});

describe("positiveSentimentShare", () => {
  it("is null without sentiment values", () => {
    expect(positiveSentimentShare([])).toEqual({ value: null, n: 0 });
  });

  it("reports the positive share as a percentage", () => {
    const result = positiveSentimentShare([
      post({ sentiment: "positive" }),
      post({ sentiment: "neutral" }),
      post({ sentiment: "positive" }),
      post({ sentiment: "negative" }),
    ]);
    expect(result).toEqual({ value: 50, n: 4 });
  });
});

describe("weekIndex", () => {
  it("puts Saturday first and Friday last", () => {
    expect(weekIndex(new Date("2026-12-12T12:00:00Z"))).toBe(0); // Saturday
    expect(weekIndex(new Date("2026-12-13T12:00:00Z"))).toBe(1); // Sunday
    expect(weekIndex(new Date("2026-12-18T12:00:00Z"))).toBe(6); // Friday
  });
});

describe("weekdaySeries", () => {
  it("returns no buckets without posts", () => {
    expect(weekdaySeries([], "en")).toEqual([]);
  });

  it("groups by publish weekday and skips unparseable dates", () => {
    const series = weekdaySeries(
      [
        post({ published_at: "2026-12-12T12:00:00Z", views: 10, likes: 1 }),
        post({ published_at: "2026-12-12T18:00:00Z", views: 5, likes: 1 }),
        post({ published_at: "not-a-date", views: 999 }),
      ],
      "en",
    );
    expect(series).toEqual([{ key: 0, label: "Sat", views: 15, interaction: 8 }]);
  });
});

describe("formatting", () => {
  it("formats compact numbers", () => {
    expect(formatCompact(148200)).toBe("148K");
    expect(formatCompact(1240000)).toBe("1.24M");
    expect(formatCompact(940)).toBe("940");
    expect(formatCompact(null)).toBe("—");
  });

  it("formats percentages and integers", () => {
    expect(formatPercent(9.451)).toBe("9.5%");
    expect(formatPercent(null)).toBe("—");
    expect(formatInteger(4820)).toBe("4,820");
    expect(formatInteger(null)).toBe("—");
  });
});
