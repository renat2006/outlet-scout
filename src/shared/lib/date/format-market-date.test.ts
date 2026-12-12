import { describe, expect, it } from "vitest";
import { formatMarketDateTime, isValidTimeZone } from "./format-market-date";

describe("formatMarketDateTime & isValidTimeZone", () => {
  it("validates IANA timezones", () => {
    expect(isValidTimeZone("Asia/Jakarta")).toBe(true);
    expect(isValidTimeZone("Europe/Moscow")).toBe(true);
    expect(isValidTimeZone("")).toBe(false);
    expect(isValidTimeZone("Mars/Olympus")).toBe(false);
  });

  it("formats UTC ISO timestamps in market timezone with explicit zone label", () => {
    const formatted = formatMarketDateTime("2026-12-12T00:30:00.000Z", "en", "Asia/Jakarta", {
      includeYear: true,
    });
    expect(formatted).toMatch(/7:30|07:30/);
    expect(formatted).toMatch(/GMT\+7|WIB/);
  });
});
