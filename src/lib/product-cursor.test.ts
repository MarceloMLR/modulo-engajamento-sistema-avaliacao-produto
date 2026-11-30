import { describe, expect, test } from "bun:test";
import {
  decodeProductCursor,
  encodeProductCursor,
  InvalidProductCursorError,
  isValidProductCursor,
} from "./product-cursor";

const base64url = (value: string) =>
  Buffer.from(value, "utf8").toString("base64url");

describe("product cursor", () => {
  test("round-trips a Postgres timestamp with microseconds", () => {
    const cursor = {
      createdAt: "2026-11-30T12:34:56.123456+00:00",
      id: "V1StGXR8_Z5jdHi6B-myT",
    };

    const encoded = encodeProductCursor(cursor);

    expect(encoded).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(decodeProductCursor(encoded)).toEqual(cursor);
  });

  test("round-trips a JavaScript ISO timestamp", () => {
    const cursor = { createdAt: "2026-11-30T12:34:56.123Z", id: "abc" };
    expect(decodeProductCursor(encodeProductCursor(cursor))).toEqual(cursor);
  });

  test.each([
    ["empty", ""],
    ["not base64url", "%%%"],
    ["no separator", base64url("2026-11-30T12:34:56Z")],
    ["too many parts", base64url("2026-11-30T12:34:56Z|a|b")],
    ["invalid timestamp", base64url("yesterday|abc")],
    ["impossible date", base64url("2026-13-45T12:34:56Z|abc")],
    ["id with PostgREST syntax", base64url("2026-11-30T12:34:56Z|a,id.gt.0")],
    ["id with quotes", base64url('2026-11-30T12:34:56Z|a"b')],
  ])("rejects a cursor that is %s", (_, cursor) => {
    expect(() => decodeProductCursor(cursor)).toThrow(
      InvalidProductCursorError,
    );
    expect(isValidProductCursor(cursor)).toBe(false);
  });
});
