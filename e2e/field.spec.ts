import { expect, test } from "@playwright/test";
import { createSampleJpegBuffer, createSampleWavBuffer } from "./helpers/fixtures";
import { loginAs } from "./helpers/telegram";

test("scout filling report remotely from home/another country is never blocked by 150 km radius", async ({
  context,
  page,
}, info) => {
  // Simulate device GPS in Moscow (9,300 km away from Jakarta).
  await context.grantPermissions(["geolocation"]);
  await context.setGeolocation({
    latitude: 55.7558,
    longitude: 37.6173,
    accuracy: 20,
  });

  await loginAs(page, { id: 9120 + info.project.name.length, firstName: "Remote", locale: "ru" });
  await page.goto("/ru/visit/new");

  // Select street venue and mock live auto-search candidate in Jakarta.
  await page.route("**/api/geo/search**", (route) =>
    route.fulfill({
      json: {
        places: [
          {
            source: "osm",
            kind: "store",
            osmId: "n:998877",
            name: `Planet Gadget ${info.project.name}`,
            address: "Jl. Raya Condet, Jakarta Timur",
            lat: -6.2812,
            lng: 106.8571,
          },
        ],
      },
    }),
  );

  await page.getByText("На улице", { exact: true }).click();
  await page.getByLabel("Автопоиск магазина или адреса").fill("Planet");
  await page
    .getByRole("button", { name: new RegExp(`Planet Gadget ${info.project.name}`) })
    .click();

  await expect(page.getByLabel("Название магазина")).toHaveValue(
    `Planet Gadget ${info.project.name}`,
  );
  await expect(page.getByText("Jl. Raya Condet, Jakarta Timur")).toBeVisible();

  // Auto-inferred or selected brand + sales + cash-only + mandatory photos & audio.
  await page.getByText("Samsung", { exact: true }).click();
  await page.getByLabel("Всего в месяц").fill("85");
  await page.getByText("Рассрочки нет (нал / QRIS)", { exact: true }).click();

  await page.getByTestId("photo-slot-signage").setInputFiles({
    name: "signage.jpg",
    mimeType: "image/jpeg",
    buffer: createSampleJpegBuffer(),
  });
  await page.getByTestId("photo-slot-counter").setInputFiles({
    name: "counter.jpg",
    mimeType: "image/jpeg",
    buffer: createSampleJpegBuffer(),
  });
  await page.getByTestId("audio-file-input").setInputFiles({
    name: "voice.wav",
    mimeType: "audio/wav",
    buffer: createSampleWavBuffer(),
  });
  await expect(page.getByText("Аудио прикреплено")).toBeVisible({ timeout: 15_000 });

  await page.getByRole("button", { name: "Отправить отчёт" }).click();
  await expect(page.getByRole("heading", { name: "Визит сохранён" })).toBeVisible();
  await expect(page.getByText(/Заполнено вне точки/)).toBeVisible();
});

test("mall conveyor keeps Mall and Floor sticky for the next kiosk in 1 tap", async ({
  page,
}, info) => {
  await loginAs(page, { id: 9180 + info.project.name.length, firstName: "MallWalk", locale: "ru" });
  await page.goto("/ru/visit/new");

  await page
    .getByRole("button", { name: /Mall Ambasador/ })
    .first()
    .click();
  await page.getByLabel("Этаж").fill("Lantai 3");
  await page.getByLabel("Павильон / №").fill("A-19");
  // Typing iBox auto-selects Apple brand!
  await page.getByLabel("Название магазина").fill(`iBox Kiosk ${info.project.name}`);
  await expect(page.getByText("Монобренд")).toBeVisible();

  await page.getByLabel("Всего в месяц").fill("140");
  await page.getByLabel("В рассрочку").fill("60");
  await page.getByText("Home Credit", { exact: true }).click();

  await page.getByTestId("photo-slot-signage").setInputFiles({
    name: "s1.jpg",
    mimeType: "image/jpeg",
    buffer: createSampleJpegBuffer(),
  });
  await page.getByTestId("photo-slot-counter").setInputFiles({
    name: "s2.jpg",
    mimeType: "image/jpeg",
    buffer: createSampleJpegBuffer(),
  });
  await page.getByTestId("audio-file-input").setInputFiles({
    name: "v1.wav",
    mimeType: "audio/wav",
    buffer: createSampleWavBuffer(),
  });
  await expect(page.getByText("Аудио прикреплено")).toBeVisible({ timeout: 15_000 });

  await page.getByRole("button", { name: "Сохранить и следующая в Mall Ambasador" }).click();

  // Stays on form with Mall Ambasador & Lantai 3 locked in, store & unit cleared!
  await expect(page.getByText(/сохранён · Следующая точка в Mall Ambasador/)).toBeVisible();
  await expect(page.getByLabel("Этаж")).toHaveValue("Lantai 3");
  await expect(page.getByLabel("Павильон / №")).toHaveValue("");
  await expect(page.getByLabel("Название магазина")).toHaveValue("");
});
