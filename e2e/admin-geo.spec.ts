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

test("admin views seeded Jakarta outlets, adds a city via Google Maps link, archives and restores it", async ({
  page,
  isMobile,
}, testInfo) => {
  await loginAs(page, { id: 1001, firstName: "Test", username: "test_admin", locale: "ru" });
  await page.goto("/ru/admin/geo", { waitUntil: "networkidle" });

  await expect(page.getByText("Индонезия").first()).toBeVisible();
  await expect(page.getByText(/Asia\/Jakarta/)).toBeVisible();
  await expect(page.getByText("Джакарта")).toBeVisible();
  await expect(page.getByText(/10 точек/)).toBeVisible();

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

  await page.getByRole("button", { name: "Добавить город" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();

  await dialog.getByLabel("Название (English)").fill(cityName);
  await dialog.getByLabel("Slug").fill(citySlug);
  await dialog
    .getByLabel("Вставьте ссылку Google Maps")
    .fill("https://www.google.com/maps/@-7.2575,112.7521,12z");

  await expect(dialog.getByLabel("Широта (lat)")).toHaveValue("-7.2575");
  await expect(dialog.getByLabel("Долгота (lng)")).toHaveValue("112.7521");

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
  const customService = `PayLater ${testInfo.project.name}`;
  await page.getByLabel("Название сервиса").fill(customService);
  await page.getByRole("button", { name: "Добавить", exact: true }).click();
  await expect(page.getByRole("button", { name: new RegExp(customService) })).toBeVisible();
});
