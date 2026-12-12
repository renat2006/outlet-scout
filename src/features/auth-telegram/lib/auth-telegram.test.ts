import { createHash, createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { buildTelegramLoginUrl } from "./build-login-url";
import { decodeTelegramAuthResult } from "./decode-auth-result";
import { sanitizeNextPath } from "./safe-next-path";
import { verifyTelegramAuth } from "./verify-telegram-auth";

const TEST_TOKEN = "123456:test-secret-token";
const NOW_SEC = 1_750_000_000;

function signPayload(
  fields: Record<string, string | number | undefined>,
  botToken = TEST_TOKEN,
): Record<string, string | number> {
  const clean: Record<string, string | number> = {};
  for (const [key, value] of Object.entries(fields)) {
    if (value !== undefined) clean[key] = value;
  }

  const dataCheckString = Object.keys(clean)
    .sort()
    .map((key) => `${key}=${String(clean[key])}`)
    .join("\n");

  const secret = createHash("sha256").update(botToken).digest();
  const hash = createHmac("sha256", secret).update(dataCheckString).digest("hex");

  return { ...clean, hash };
}

describe("verifyTelegramAuth", () => {
  it("accepts a valid signed payload", () => {
    const payload = signPayload({
      id: 424242,
      first_name: "Renat",
      last_name: "Test",
      username: "renat_dev",
      auth_date: NOW_SEC - 30,
    });

    const result = verifyTelegramAuth(payload, TEST_TOKEN, NOW_SEC);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.id).toBe(424242);
      expect(result.data.first_name).toBe("Renat");
      expect(result.data.username).toBe("renat_dev");
    }
  });

  it("rejects a payload when a signed field is tampered with", () => {
    const payload = signPayload({
      id: 424242,
      first_name: "Renat",
      auth_date: NOW_SEC - 10,
    });

    const result = verifyTelegramAuth({ ...payload, first_name: "Attacker" }, TEST_TOKEN, NOW_SEC);
    expect(result).toEqual({ ok: false, reason: "invalid" });
  });

  it("rejects a payload with a bad hash", () => {
    const payload = signPayload({
      id: 424242,
      first_name: "Renat",
      auth_date: NOW_SEC - 10,
    });

    const result = verifyTelegramAuth({ ...payload, hash: "0".repeat(64) }, TEST_TOKEN, NOW_SEC);
    expect(result).toEqual({ ok: false, reason: "invalid" });
  });

  it("rejects a validly signed payload older than 24 hours", () => {
    const payload = signPayload({
      id: 424242,
      first_name: "Renat",
      auth_date: NOW_SEC - 86_401,
    });

    const result = verifyTelegramAuth(payload, TEST_TOKEN, NOW_SEC);
    expect(result).toEqual({ ok: false, reason: "expired" });
  });

  it("rejects a validly signed payload too far in the future", () => {
    const payload = signPayload({
      id: 424242,
      first_name: "Renat",
      auth_date: NOW_SEC + 61,
    });

    const result = verifyTelegramAuth(payload, TEST_TOKEN, NOW_SEC);
    expect(result).toEqual({ ok: false, reason: "expired" });
  });
});

describe("decodeTelegramAuthResult", () => {
  it("round-trips base64url JSON including Unicode names without padding", () => {
    const original = { id: 1001, first_name: "Ренат", auth_date: NOW_SEC, hash: "a".repeat(64) };
    const encoded = Buffer.from(JSON.stringify(original), "utf8").toString("base64url");

    expect(decodeTelegramAuthResult(`#tgAuthResult=${encoded}`)).toEqual(original);
    expect(decodeTelegramAuthResult("#other=1")).toBeNull();
    expect(decodeTelegramAuthResult("#tgAuthResult=!!!not-base64")).toBeNull();
  });
});

describe("buildTelegramLoginUrl", () => {
  it("builds oauth.telegram.org URL with bot_id, origin, and localized return_to", () => {
    const url = buildTelegramLoginUrl({
      botToken: TEST_TOKEN,
      appUrl: "https://scout.renat.site/",
      locale: "ru",
    });

    expect(url).toBe(
      "https://oauth.telegram.org/auth?bot_id=123456&origin=https%3A%2F%2Fscout.renat.site&request_access=write&return_to=https%3A%2F%2Fscout.renat.site%2Fru%2Fauth%2Ftelegram",
    );
  });

  it("preserves a validated internal next path and rejects external URLs", () => {
    expect(sanitizeNextPath("/ru/admin/visits?visit=11111111-2222-4333-8444-555555555555")).toEqual(
      {
        fullPath: "/ru/admin/visits?visit=11111111-2222-4333-8444-555555555555",
        routerPath: "/admin/visits?visit=11111111-2222-4333-8444-555555555555",
      },
    );
    expect(sanitizeNextPath("https://evil.example/phish")).toBeNull();
    expect(sanitizeNextPath("//evil.example")).toBeNull();
    expect(sanitizeNextPath("/ru/admin/../secret")).toBeNull();

    const withNext = buildTelegramLoginUrl({
      botToken: TEST_TOKEN,
      appUrl: "https://scout.renat.site",
      locale: "ru",
      nextPath: "/ru/visit/11111111-2222-4333-8444-555555555555",
    });
    expect(withNext).toContain("auth%2Ftelegram%3Fnext%3D");
  });
});
