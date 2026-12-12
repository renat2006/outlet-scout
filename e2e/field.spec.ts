import { expect, test } from "@playwright/test";
import { loginAs } from "./helpers/telegram";

test("team coverage preserves selection and map pin replaces pasted coordinates", async ({
  page,
}, info) => {
  await loginAs(page, { id: 9120 + info.project.name.length, firstName: "Field", locale: "ru" });
  await page.goto("/ru/visit/new");
  await page.getByLabel("Поиск магазина").fill("Sumber Roxy");
  await page.getByText("Sumber Roxy", { exact: true }).click();
  await page.getByLabel(/Без визитов команды/).check();
  await expect(page.getByRole("link", { name: /Маршрут до Sumber/ })).toHaveAttribute(
    "href",
    "https://www.google.com/maps/dir/?api=1&destination=-6.166277,106.802805",
  );
  await page.getByText("Новая точка", { exact: true }).click();
  await page.getByLabel("Название магазина").fill("Field test");
  const maps = page.getByLabel("Вставьте ссылку Google Maps");
  await maps.fill("https://www.google.com/maps/@-6.175392,106.827153,17z");
  await expect(page.getByText(/-6.175392, 106.827153/)).toBeVisible();
  await page.route("https://tiles.openfreemap.org/styles/positron", (route) =>
    route.fulfill({
      json: { version: 8, sources: {}, layers: [{ id: "background", type: "background" }] },
    }),
  );
  await page.getByRole("button", { name: "Выбрать на карте" }).click();
  const pin = page.getByRole("button", { name: "Подтвердить точку" });
  await expect(pin).toBeEnabled({ timeout: 18000 });
  await page.locator("canvas.maplibregl-canvas").click({ position: { x: 80, y: 112 } });
  await pin.click();
  await expect(maps).toHaveValue("");
  await expect(page.getByText(/-6.175392, 106.827153/)).toHaveCount(0);
  await page.getByRole("button", { name: "Далее" }).click();
  await expect(page.getByText("Шаг 2 из 3")).toBeVisible();
});

test("failed map keeps the link usable and offers an existing store instead of duplicating it", async ({
  page,
}, info) => {
  await loginAs(page, { id: 9180 + info.project.name.length, firstName: "Field", locale: "ru" });
  await page.goto("/ru/visit/new");
  await page.getByText("Новая точка", { exact: true }).click();
  await page.getByLabel("Название магазина").fill("sumber roxy");
  await page.route("https://tiles.openfreemap.org/styles/positron", (route) => route.abort());
  await page.getByRole("button", { name: "Выбрать на карте" }).click();
  await expect(page.getByText(/Карта не загрузилась/)).toBeVisible({ timeout: 17000 });
  await page
    .getByLabel("Вставьте ссылку Google Maps")
    .fill("https://www.google.com/maps/@-6.166277,106.802805,17z");
  await page.getByRole("button", { name: "Выбрать эту точку" }).click();
  await expect(page.getByRole("radio", { name: /Sumber Roxy/ })).toBeChecked();
  await expect(page.getByRole("button", { name: "Далее" })).toBeEnabled();
});
