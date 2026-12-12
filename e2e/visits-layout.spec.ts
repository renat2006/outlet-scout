import { expect, test } from "@playwright/test";
import { loginAs } from "./helpers/telegram";

test("the entire map fits without page scrolling and can expand and restore", async ({ page }) => {
  await loginAs(page, { id: 1001, firstName: "Test" });
  const desktop = (page.viewportSize()?.width ?? 0) >= 1024;
  if (desktop) await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto("/ru/admin/visits");
  if (!desktop) await page.getByText("Карта", { exact: true }).click();
  const map = page.getByTestId("visits-map");
  await expect(map).toBeInViewport({ ratio: 1 });
  const original = await map.boundingBox();
  if (desktop) {
    await page.getByRole("button", { name: "Фильтры", exact: true }).click();
    const results = page.getByTestId("visit-results");
    await results.evaluate((el) => {
      el.scrollTop = el.scrollHeight;
    });
    expect(await results.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
    expect(await map.boundingBox()).toEqual(original);
  }
  await page.getByRole("button", { name: "Развернуть карту" }).click();
  const viewport = page.viewportSize();
  expect(await map.boundingBox()).toEqual({ x: 0, y: 0, ...viewport });
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "Развернуть карту" })).toBeVisible();
  expect(await map.boundingBox()).toEqual(original);
  expect(
    await page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight),
  ).toBeLessThanOrEqual(0);
});
