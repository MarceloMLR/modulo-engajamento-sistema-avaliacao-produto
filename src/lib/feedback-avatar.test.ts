import { describe, expect, test } from "bun:test";
import { getAvatarUrl, getDisplayName, getInitials } from "./feedback-avatar";

describe("getAvatarUrl", () => {
  test("builds a DiceBear 10.x SVG URL seeded with the account id", () => {
    const url = new URL(getAvatarUrl("V1StGXR8_Z5jdHi6B-myT"));
    expect(url.origin).toBe("https://api.dicebear.com");
    expect(url.pathname).toMatch(/^\/10\.x\/[a-z-]+\/svg$/);
    expect(url.searchParams.get("seed")).toBe("V1StGXR8_Z5jdHi6B-myT");
  });

  test("keeps list separators as literal commas (the API rejects %2C)", () => {
    const url = getAvatarUrl("account_1");
    expect(url).not.toContain("%2C");
    expect(url).toMatch(/backgroundColor=[0-9a-f]{6}(,[0-9a-f]{6})+$/);
  });

  test("encodes the seed", () => {
    expect(getAvatarUrl("a b&c")).toContain("seed=a%20b%26c&");
  });

  test("is deterministic", () => {
    expect(getAvatarUrl("account_1")).toBe(getAvatarUrl("account_1"));
  });
});

describe("getInitials", () => {
  test("uses the first letter of each name", () => {
    expect(getInitials("ana", " Silva")).toBe("AS");
    expect(getInitials("", "")).toBe("?");
  });
});

describe("getDisplayName", () => {
  test("joins first and last name, with a fallback", () => {
    expect(getDisplayName("Ana", "Silva")).toBe("Ana Silva");
    expect(getDisplayName("", "")).toBe("Pessoa usuária");
  });
});
