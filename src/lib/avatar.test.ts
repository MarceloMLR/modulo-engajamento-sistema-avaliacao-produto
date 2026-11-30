import { describe, expect, test } from "bun:test";
import { getAvatarUrl, getDisplayName, getInitials } from "./avatar";

describe("getAvatarUrl", () => {
  test("uses the DiceBear 10.x SVG endpoint seeded by the account id", () => {
    const url = new URL(getAvatarUrl("V1StGXR8_Z5jdHi6B-myT"));

    expect(url.origin).toBe("https://api.dicebear.com");
    expect(url.pathname).toMatch(/^\/10\.x\/[a-z-]+\/svg$/);
    expect(url.searchParams.get("seed")).toBe("V1StGXR8_Z5jdHi6B-myT");
  });

  test("keeps list separators as literal commas (DiceBear rejects %2C)", () => {
    expect(getAvatarUrl("acc_1")).toMatch(
      /backgroundColor=[0-9a-f]{6}(,[0-9a-f]{6})+$/,
    );
    expect(getAvatarUrl("acc_1")).not.toContain("%2C");
  });

  test("encodes the seed", () => {
    const url = new URL(getAvatarUrl("a b&c"));
    expect(url.searchParams.get("seed")).toBe("a b&c");
  });

  test("is deterministic", () => {
    expect(getAvatarUrl("acc_1")).toBe(getAvatarUrl("acc_1"));
  });
});

describe("getInitials", () => {
  test("takes the first letter of first and last name", () => {
    expect(getInitials("ana", " Silva")).toBe("AS");
    expect(getInitials(" élida ", "ávila")).toBe("ÉÁ");
  });

  test("falls back to ? when both names are empty", () => {
    expect(getInitials("", "")).toBe("?");
  });
});

describe("getDisplayName", () => {
  test("joins first and last name, with a fallback", () => {
    expect(getDisplayName("Ana", "Silva")).toBe("Ana Silva");
    expect(getDisplayName(" Ana ", "")).toBe("Ana");
    expect(getDisplayName("", "")).toBe("Pessoa usuária");
  });
});
