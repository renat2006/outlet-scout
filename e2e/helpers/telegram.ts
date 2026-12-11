import { createHash, createHmac } from "node:crypto";
import { expect, type Page } from "@playwright/test";

const TEST_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN ?? "123456:ci-test-token";

export function signTelegramPayload(
  fields: Record<string, string | number>,
  botToken = TEST_BOT_TOKEN,
) {
  const dataCheckString = Object.keys(fields)
    .sort()
    .map((key) => `${key}=${String(fields[key])}`)
    .join("\n");
  const secret = createHash("sha256").update(botToken).digest();
  const hash = createHmac("sha256", secret).update(dataCheckString).digest("hex");
  return { ...fields, hash };
}

export function encodeFragment(payload: Record<string, unknown>): string {
  return Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
}

export async function loginAs(
  page: Page,
  options: { id: number; firstName: string; username?: string; locale?: "en" | "id" | "ru" },
) {
  const locale = options.locale ?? "ru";
  const payload = signTelegramPayload({
    id: options.id,
    first_name: options.firstName,
    ...(options.username ? { username: options.username } : {}),
    auth_date: Math.floor(Date.now() / 1000),
  });

  await page.goto(`/${locale}/auth/telegram#tgAuthResult=${encodeFragment(payload)}`);
  await expect(page).toHaveURL(new RegExp(`/${locale}/app$`));
}
