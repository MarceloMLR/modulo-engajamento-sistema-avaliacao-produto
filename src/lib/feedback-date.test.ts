import { describe, expect, test } from "bun:test";
import { formatFullDate, formatRelativeDate } from "./feedback-date";

const now = new Date("2026-11-30T12:00:00Z");

describe("formatRelativeDate", () => {
  test("reads as 'agora mesmo' under a minute and for future timestamps", () => {
    expect(formatRelativeDate("2026-11-30T11:59:30Z", now)).toBe("agora mesmo");
    expect(formatRelativeDate("2026-11-30T12:00:05Z", now)).toBe("agora mesmo");
  });

  test("formats past dates in pt-BR with a suffix", () => {
    expect(formatRelativeDate("2026-11-30T11:55:00Z", now)).toBe(
      "há 5 minutos",
    );
    expect(formatRelativeDate("2026-11-30T09:00:00Z", now)).toBe("há 3 horas");
    expect(formatRelativeDate("2026-11-28T12:00:00Z", now)).toBe("há 2 dias");
    expect(formatRelativeDate("2025-11-30T12:00:00Z", now)).toBe("há 1 ano");
  });
});

describe("formatFullDate", () => {
  test("formats the date in Brasília time", () => {
    // 10:00 UTC is 07:00 in São Paulo (UTC-3, no daylight saving time)
    const formatted = formatFullDate("2026-11-28T10:00:00Z");
    expect(formatted).toContain("28 de novembro de 2026");
    expect(formatted).toContain("07:00");
  });
});
