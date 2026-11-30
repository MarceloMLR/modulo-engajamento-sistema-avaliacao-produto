import { describe, expect, test } from "bun:test";
import { getAvatarUrl, getInitials } from "./account-avatar-data";

describe("getAvatarUrl", () => {
  test("uses the DiceBear 10.x SVG endpoint seeded by the account id", () => {
    const url = new URL(getAvatarUrl("V1StGXR8_Z5jdHi6B-myT"));

    expect(url.origin).toBe("https://api.dicebear.com");
    expect(url.pathname).toStartWith("/10.x/");
    expect(url.pathname).toEndWith("/svg");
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
});

describe("getInitials", () => {
  test("takes the first letter of first and last name", () => {
    expect(getInitials("Ana", "Silva")).toBe("AS");
    expect(getInitials(" élida ", "ávila")).toBe("ÉÁ");
  });
});
