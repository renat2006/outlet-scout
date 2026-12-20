import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { loginAs } from "./helpers/telegram";

test("unauthenticated /ru/admin/geo redirects to /ru", async ({ page }) => {
  await page.goto("/ru/admin/geo", { waitUntil: "networkidle" });
  await expect(page).toHaveURL(/\/ru$/);
});

test("non-admin user is redirected from /ru/admin/geo to /ru/app", async ({ page }) => {
  await loginAs(page, { id: 2002, firstName: "Agent", locale: "ru" });
  await page.goto("/ru/admin/geo", { waitUntil: "networkidle" });
  await expect(page).toHaveURL(/\/ru\/app$/);
});

test("admin views seeded Jakarta malls & outlets, adds a city via live auto-search, archives and restores it", async ({
  page,
  isMobile,
}, testInfo) => {
  await loginAs(page, { id: 1001, firstName: "Test", username: "test_admin", locale: "ru" });
  await page.goto("/ru/admin/geo", { waitUntil: "networkidle" });

  await expect(page.getByText("Индонезия").first()).toBeVisible();
  await expect(page.getByText(/Asia\/Jakarta/)).toBeVisible();
  await expect(page.getByText("Джакарта")).toBeVisible();
  await expect(page.getByText(/12 ТЦ/)).toBeVisible();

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

  const cityName = `Surabaya ${testInfo.project.name}`;
  const citySlug = `surabaya-${testInfo.project.name}`;

  await page.route("**/api/geo/search**", (route) =>
    route.fulfill({
      json: {
        cities: [
          {
            osmId: `r:${citySlug}`,
            nameEn: cityName,
            nameId: cityName,
            nameRu: cityName,
            displayName: `${cityName}, East Java, Indonesia`,
            slug: citySlug,
            centerLat: -7.2575,
            centerLng: 112.7521,
            bboxSouth: -7.35,
            bboxNorth: -7.19,
            bboxWest: 112.6,
            bboxEast: 112.85,
            defaultZoom: 12,
          },
        ],
      },
    }),
  );

  await page.getByRole("button", { name: "Добавить город" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();

  // Disable external OSM discovery during fast E2E test creation.
  await dialog.getByText(/Сразу спарсить ТЦ/).click();
  await dialog.getByLabel("Автопоиск города").fill("Surabaya");
  await dialog.getByRole("button", { name: new RegExp(cityName) }).click();

  await dialog.getByRole("button", { name: "Сохранить" }).click();
  await expect(dialog).toBeHidden();

  const cityRow = page.getByRole("listitem").filter({ hasText: citySlug });
  await expect(cityRow).toBeVisible();
  await expect(cityRow).toContainText(cityName);

  await cityRow.getByRole("button", { name: "В архив" }).click();
  await cityRow.getByRole("button", { name: "Подтвердить" }).click();
  await expect(cityRow).toContainText("В архиве");

  await cityRow.getByRole("button", { name: "Восстановить" }).click();
  await expect(cityRow).not.toContainText("В архиве");
  await expect(cityRow).toContainText("Виден агентам");

  await expect(page.getByRole("heading", { name: "Сервисы рассрочки" })).toBeVisible();
  await expect(page.getByRole("button", { name: /Kredivo/ })).toBeVisible();
  await expect(page.getByRole("button", { name: /MegaZip/ })).toBeVisible();
  const customService = `PayLater ${testInfo.project.name}`;
  await page.getByLabel("Название сервиса").fill(customService);
  await page.getByRole("button", { name: "Добавить", exact: true }).click();
  await expect(page.getByRole("button", { name: new RegExp(customService) })).toBeVisible();
});
