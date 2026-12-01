import { describe, expect, test } from "bun:test";
import { fingerprintFeedbacks } from "./feedbacks-fingerprint";

const first = { id: "f1", score: 5, comment: "Ótimo som" };
const second = { id: "f2", score: 2, comment: "Bateria fraca" };

describe("fingerprintFeedbacks", () => {
  test("returns a SHA-256 hex digest", () => {
    expect(fingerprintFeedbacks([first])).toMatch(/^[0-9a-f]{64}$/);
  });

  test("is the same for the same reviews in any order", () => {
    expect(fingerprintFeedbacks([first, second])).toBe(
      fingerprintFeedbacks([second, first]),
    );
  });

  test("changes when a review is added or removed", () => {
    const both = fingerprintFeedbacks([first, second]);
    expect(fingerprintFeedbacks([first])).not.toBe(both);
    expect(
      fingerprintFeedbacks([
        first,
        second,
        { id: "f3", score: 4, comment: "Bom" },
      ]),
    ).not.toBe(both);
  });

  test("changes when a review is edited", () => {
    const original = fingerprintFeedbacks([first]);
    expect(fingerprintFeedbacks([{ ...first, score: 4 }])).not.toBe(original);
    expect(fingerprintFeedbacks([{ ...first, comment: "Ótimo" }])).not.toBe(
      original,
    );
  });

  test("does not mix up field boundaries", () => {
    expect(
      fingerprintFeedbacks([{ id: "f1", score: 1, comment: "1 a" }]),
    ).not.toBe(fingerprintFeedbacks([{ id: "f11", score: 1, comment: "a" }]));
  });
});
