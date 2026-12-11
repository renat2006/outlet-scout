import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const LOCALES = ["en", "id", "ru"] as const;

for (const locale of LOCALES) {
  test(`/${locale} satisfies responsive, touch-target, lang, and axe accessibility gates`, async ({
    page,
    isMobile,
  }) => {
    const response = await page.goto(`/${locale}`, { waitUntil: "networkidle" });
    expect(response?.status()).toBe(200);

    await expect(page.locator("html")).toHaveAttribute("lang", locale);

    const overflow = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }));
    expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.innerWidth);

    if (isMobile) {
      const interactive = page.locator(
        'button, a[href], input:not([type="hidden"]), select, textarea, [role="button"], [role="switch"]',
      );
      const count = await interactive.count();
      expect(count).toBeGreaterThan(0);

      for (let i = 0; i < count; i++) {
        const el = interactive.nth(i);
        if (!(await el.isVisible())) continue;
        const box = await el.boundingBox();
        expect(box, `Interactive element #${i} should have a bounding box`).not.toBeNull();
        if (box) {
          expect(box.width).toBeGreaterThanOrEqual(44);
          expect(box.height).toBeGreaterThanOrEqual(44);
        }
      }
    }

    const axeResults = await new AxeBuilder({ page }).analyze();
    const blockingViolations = axeResults.violations.filter(
      (v) => v.impact === "serious" || v.impact === "critical",
    );
    expect(blockingViolations).toEqual([]);
  });
}

test("switches locale via native select and serves /api/health", async ({ page, request }) => {
  const health = await request.get("/api/health");
  expect(health.status()).toBe(200);
  const body = await health.json();
  expect(body.status).toBe("ok");

  await page.goto("/en", { waitUntil: "networkidle" });
  const select = page.locator("select");
  await select.selectOption("ru");
  await expect(page).toHaveURL(/\/ru$/);
  await expect(page.locator("html")).toHaveAttribute("lang", "ru");
});
