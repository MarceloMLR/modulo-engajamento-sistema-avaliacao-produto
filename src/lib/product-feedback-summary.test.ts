import { describe, expect, test } from "bun:test";
import {
  formatAverage,
  formatReviewCount,
  sortNewestFirst,
  summarizeRatings,
} from "./product-feedback-summary";

const at = (score: number, createdAt: string) => ({ score, createdAt });

describe("summarizeRatings", () => {
  test("returns no average and zero counts without reviews", () => {
    expect(summarizeRatings([])).toEqual({
      average: null,
      count: 0,
      distribution: [
        { score: 5, count: 0 },
        { score: 4, count: 0 },
        { score: 3, count: 0 },
        { score: 2, count: 0 },
        { score: 1, count: 0 },
      ],
    });
  });

  test("averages scores rounded to one decimal and counts each score", () => {
    const summary = summarizeRatings([
      at(5, "2026-11-01T00:00:00Z"),
      at(4, "2026-11-02T00:00:00Z"),
      at(4, "2026-11-03T00:00:00Z"),
    ]);

    // 13 / 3 = 4.333...
    expect(summary.average).toBe(4.3);
    expect(summary.count).toBe(3);
    expect(summary.distribution).toContainEqual({ score: 5, count: 1 });
    expect(summary.distribution).toContainEqual({ score: 4, count: 2 });
    expect(summary.distribution).toContainEqual({ score: 1, count: 0 });
  });

  test("rounds half up", () => {
    // 17 / 4 = 4.25 -> 4.3
    const summary = summarizeRatings([
      at(5, "2026-11-01T00:00:00Z"),
      at(5, "2026-11-01T00:00:00Z"),
      at(4, "2026-11-01T00:00:00Z"),
      at(3, "2026-11-01T00:00:00Z"),
    ]);
    expect(summary.average).toBe(4.3);
  });
});

describe("sortNewestFirst", () => {
  test("orders by createdAt descending without mutating the input", () => {
    const input = [
      at(1, "2026-11-01T10:00:00Z"),
      at(2, "2026-11-03T10:00:00Z"),
      at(3, "2026-11-02T10:00:00Z"),
    ];

    const sorted = sortNewestFirst(input);

    expect(sorted.map((feedback) => feedback.score)).toEqual([2, 3, 1]);
    expect(input[0]?.score).toBe(1);
  });

  test("compares instants, not strings with different offsets", () => {
    const sorted = sortNewestFirst([
      at(1, "2026-11-01T10:00:00+00:00"),
      at(2, "2026-11-01T09:00:00-03:00"), // 12:00 UTC, newer
    ]);
    expect(sorted[0]?.score).toBe(2);
  });
});

describe("formatReviewCount", () => {
  test("handles zero, singular and plural", () => {
    expect(formatReviewCount(0)).toBe("Nenhuma avaliação");
    expect(formatReviewCount(1)).toBe("1 avaliação");
    expect(formatReviewCount(1234)).toBe("1.234 avaliações");
  });
});

describe("formatAverage", () => {
  test("uses the pt-BR decimal comma with one decimal", () => {
    expect(formatAverage(4.3)).toBe("4,3");
    expect(formatAverage(5)).toBe("5,0");
  });
});
