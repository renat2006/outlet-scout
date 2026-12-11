import { createHash, createHmac } from "node:crypto";
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const TEST_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN ?? "123456:ci-test-token";

function signTelegramPayload(fields: Record<string, string | number>, botToken = TEST_BOT_TOKEN) {
  const dataCheckString = Object.keys(fields)
    .sort()
    .map((key) => `${key}=${String(fields[key])}`)
    .join("\n");
  const secret = createHash("sha256").update(botToken).digest();
  const hash = createHmac("sha256", secret).update(dataCheckString).digest("hex");
  return { ...fields, hash };
}

function encodeFragment(payload: Record<string, unknown>): string {
  return Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
}

test("unauthenticated /ru/app redirects to /ru", async ({ page }) => {
  await page.goto("/ru/app", { waitUntil: "networkidle" });
  await expect(page).toHaveURL(/\/ru$/);
});

test("sign-in page renders enabled Telegram OAuth link with bot_id", async ({ page }) => {
  await page.goto("/ru", { waitUntil: "networkidle" });
  const link = page.getByRole("link", { name: "Войти через Telegram" });
  await expect(link).toBeVisible();
  const href = await link.getAttribute("href");
  expect(href).toMatch(/^https:\/\/oauth\.telegram\.org\/auth\?bot_id=123456&/);
});

test("signed Telegram callback creates admin session, passes layout/a11y checks, and signs out", async ({
  page,
  isMobile,
}) => {
  const payload = signTelegramPayload({
    id: 1001,
    first_name: "Test",
    username: "test_admin",
    auth_date: Math.floor(Date.now() / 1000),
  });

  await page.goto(`/ru/auth/telegram#tgAuthResult=${encodeFragment(payload)}`);

  await expect(page).toHaveURL(/\/ru\/app$/);
  await expect(page.getByRole("heading", { name: /Test/ })).toBeVisible();
  await expect(page.getByText("Администратор")).toBeVisible();

  const overflow = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.innerWidth);

  if (isMobile) {
    const interactive = page.locator(
      'button:not([disabled]), a[href], input:not([type="hidden"]), select',
    );
    const count = await interactive.count();
    expect(count).toBeGreaterThan(0);
    for (let i = 0; i < count; i++) {
      const el = interactive.nth(i);
      if (!(await el.isVisible())) continue;
      const box = await el.boundingBox();
      expect(box).not.toBeNull();
      if (box) {
        expect(box.width).toBeGreaterThanOrEqual(44);
        expect(box.height).toBeGreaterThanOrEqual(44);
      }
    }
  }

  const axeResults = await new AxeBuilder({ page }).analyze();
  const blocking = axeResults.violations.filter(
    (v) => v.impact === "serious" || v.impact === "critical",
  );
  expect(blocking).toEqual([]);

  await page.getByRole("button", { name: "Выйти" }).click();
  await expect(page).toHaveURL(/\/ru$/);

  await page.goto("/ru/app", { waitUntil: "networkidle" });
  await expect(page).toHaveURL(/\/ru$/);
});

test("tampered Telegram hash shows error state with retry link", async ({ page }) => {
  const payload = signTelegramPayload({
    id: 1001,
    first_name: "Test",
    auth_date: Math.floor(Date.now() / 1000),
  });
  const tampered = { ...payload, first_name: "Tampered" };

  await page.goto(`/ru/auth/telegram#tgAuthResult=${encodeFragment(tampered)}`);

  await expect(page.locator("main").getByRole("alert")).toBeVisible();
  await expect(page.getByText("Не удалось подтвердить вход через Telegram.")).toBeVisible();
  const retry = page.getByRole("link", { name: "Попробовать снова" });
  await expect(retry).toHaveAttribute("href", "/ru");
});
