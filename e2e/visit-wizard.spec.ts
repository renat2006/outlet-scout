import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import { createSampleJpegBuffer, createSampleWavBuffer } from "./helpers/fixtures";
import { loginAs } from "./helpers/telegram";

const PROJECT_ID_OFFSET: Record<string, number> = {
  "android-small": 0,
  "iphone-13": 10,
  "ipad-mini": 20,
  "desktop-1440": 30,
};

async function assertResponsiveAndA11y(page: Page, isMobile: boolean) {
  const overflow = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.innerWidth);

  if (isMobile) {
    const interactive = page.locator(
      'button:not([disabled]), a[href], select, input:not([type="hidden"]):not([type="file"]):not([type="radio"]):not([type="checkbox"])',
    );
    const count = await interactive.count();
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

  await page.evaluate(async () => {
    const finite = document
      .getAnimations()
      .filter((anim) => anim.effect?.getTiming().iterations !== Number.POSITIVE_INFINITY);
    await Promise.all(finite.map((anim) => anim.finished.catch(() => undefined)));
  });

  const axeResults = await new AxeBuilder({ page }).analyze();
  const blocking = axeResults.violations.filter(
    (v) => v.impact === "serious" || v.impact === "critical",
  );
  expect(blocking).toEqual([]);
}

test("unauthenticated /ru/visit/new redirects to /ru", async ({ page }) => {
  await page.goto("/ru/visit/new", { waitUntil: "networkidle" });
  await expect(page).toHaveURL(/\/ru$/);
});

test("agent completes single-screen zero-gap checklist, auto-derives multibrand, and uses mall conveyor", async ({
  context,
  page,
  isMobile,
}, testInfo) => {
  const offset = PROJECT_ID_OFFSET[testInfo.project.name] ?? 0;
  const agentId = 5005 + offset;

  await context.grantPermissions(["geolocation"]);
  await context.setGeolocation({
    latitude: -6.166277,
    longitude: 106.802805,
    accuracy: 15,
  });

  await loginAs(page, { id: agentId, firstName: "FieldAgent", locale: "ru" });

  await page.getByRole("link", { name: "Новый визит" }).click();
  await expect(page).toHaveURL(/\/ru\/visit\/new$/);

  await expect(page.getByRole("heading", { name: "Анкета точки" })).toBeVisible();
  await assertResponsiveAndA11y(page, isMobile);

  // Auto-GPS detects ITC Roxy Mas nearby; select it in 1 tap.
  await page
    .getByRole("button", { name: /ITC Roxy Mas/ })
    .first()
    .click();
  await expect(page.getByRole("button", { name: "Сменить ТЦ" })).toBeVisible();

  // Select known store inside ITC Roxy Mas in 1 tap.
  await page.getByRole("button", { name: /Sumber Roxy/ }).click();
  await expect(page.getByLabel("Этаж")).toHaveValue("Lantai Dasar");
  await expect(page.getByLabel("Павильон / №")).toHaveValue("86");

  // Select 2 brands -> Multibrand badge appears automatically with ZERO manual toggle switch.
  await page.getByText("Samsung", { exact: true }).click();
  await expect(page.getByText("Монобренд")).toBeVisible();
  await page.getByText("Xiaomi", { exact: true }).click();
  await expect(page.getByText("Мультибренд · 2")).toBeVisible();
  await expect(page.getByRole("switch", { name: "Мультибренд" })).toHaveCount(0);

  // Integer validation + strict provider requirement.
  await page.getByLabel("Всего в месяц").fill("12.5");
  await page.getByLabel("В рассрочку").fill("5");
  await expect(page.getByText("Введите целое число от 0 до 100 000")).toBeVisible();

  await page.getByLabel("Всего в месяц").fill("120");
  await page.getByLabel("В рассрочку").fill("50");
  await expect(page.getByText("42% в рассрочку")).toBeVisible();
  await page.getByText("Kredivo", { exact: true }).click();

  // Mandatory concrete photo slots (1. Signage, 2. Counter/POS).
  await page.getByTestId("photo-slot-signage").setInputFiles({
    name: `signage-${testInfo.project.name}.jpg`,
    mimeType: "image/jpeg",
    buffer: createSampleJpegBuffer(),
  });
  await page.getByTestId("photo-slot-counter").setInputFiles({
    name: `counter-${testInfo.project.name}.jpg`,
    mimeType: "image/jpeg",
    buffer: createSampleJpegBuffer(),
  });
  await expect(page.getByText("2 из 2 обяз.")).toBeVisible();

  // Mandatory voice report without consent blockade.
  await page.getByTestId("audio-file-input").setInputFiles({
    name: `voice-${testInfo.project.name}.wav`,
    mimeType: "audio/wav",
    buffer: createSampleWavBuffer(),
  });
  await expect(page.getByText("Аудио прикреплено")).toBeVisible({ timeout: 15_000 });

  await page.getByLabel("Комментарий").fill(`Test visit from ${testInfo.project.name}`);
  await assertResponsiveAndA11y(page, isMobile);

  await page.getByRole("button", { name: "Отправить отчёт" }).click();

  await expect(page.getByRole("heading", { name: "Визит сохранён" })).toBeVisible();
  await expect(page.getByText(/На точке/)).toBeVisible();
  await expect(page.getByRole("button", { name: /Ещё точка в ITC Roxy Mas/ })).toBeVisible();

  await page.getByRole("link", { name: "На главную" }).click();
  await expect(page).toHaveURL(/\/ru\/app$/);
  await expect(page.getByRole("link", { name: /Следующая точка в ITC Roxy Mas/ })).toBeVisible();

  const recentLink = page.getByRole("link", { name: /Sumber Roxy/ }).first();
  await expect(recentLink).toBeVisible();
  await recentLink.click();

  await expect(page).toHaveURL(/\/ru\/visit\/[0-9a-f-]{36}$/);
  await expect(page.getByRole("heading", { name: "Sumber Roxy" })).toBeVisible();
  await expect(page.getByText("1. Вывеска и вход")).toBeVisible();
  await expect(page.getByText("2. Прилавок и POS")).toBeVisible();
  await assertResponsiveAndA11y(page, isMobile);
});

test("offline slot photos and audio survive reload via IndexedDB and auto-send back online", async ({
  context,
  page,
}, testInfo) => {
  const offset = PROJECT_ID_OFFSET[testInfo.project.name] ?? 0;
  const agentId = 7007 + offset;

  await loginAs(page, { id: agentId, firstName: "DraftAgent", locale: "ru" });
  await page.goto("/ru/visit/new");

  await page
    .getByRole("button", { name: /ITC Roxy Mas/ })
    .first()
    .click();
  await page.getByRole("button", { name: /Sumber Roxy/ }).click();
  await page.getByText("Samsung", { exact: true }).click();
  await page.getByLabel("Всего в месяц").fill("120");
  await page.getByText("Рассрочки нет (нал / QRIS)", { exact: true }).click();

  await page.route("**/api/media", (route) => {
    if (route.request().method() === "POST") {
      return route.abort("internetdisconnected");
    }
    return route.continue();
  });

  await page.getByTestId("photo-slot-signage").setInputFiles({
    name: `signage-off-${testInfo.project.name}.jpg`,
    mimeType: "image/jpeg",
    buffer: createSampleJpegBuffer(),
  });
  await page.getByTestId("photo-slot-counter").setInputFiles({
    name: `counter-off-${testInfo.project.name}.jpg`,
    mimeType: "image/jpeg",
    buffer: createSampleJpegBuffer(),
  });
  await page.getByTestId("audio-file-input").setInputFiles({
    name: `audio-off-${testInfo.project.name}.wav`,
    mimeType: "audio/wav",
    buffer: createSampleWavBuffer(),
  });
  await expect(page.getByText("Сохранено на телефоне").first()).toBeVisible({ timeout: 15_000 });

  await page.reload();
  await expect(page.getByText("Черновик восстановлен")).toBeVisible();
  await expect(page.getByText("2 из 2 обяз.")).toBeVisible();

  await page.unroute("**/api/media");
  await context.setOffline(true);
  await expect(page.getByText("Нет сети — данные сохранены на телефоне")).toBeVisible();

  await page.getByRole("button", { name: "Отправить отчёт" }).click();
  await expect(page.getByText("Отправим автоматически, когда появится связь")).toBeVisible();

  await context.setOffline(false);
  await expect(page.getByRole("heading", { name: "Визит сохранён" })).toBeVisible({
    timeout: 20_000,
  });
});
