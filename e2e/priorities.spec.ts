import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { createSampleJpegBuffer } from "./helpers/fixtures";
import { loginAs } from "./helpers/telegram";

test("latest store filters, CSV and slot-labeled photo viewer keep the same context", async ({
  page,
}, info) => {
  const names: Record<string, string> = {
    "android-small": "Digimap Pondok Indah Mall 2",
    "iphone-13": "Erafone Central Park",
    "ipad-mini": "iBox Mall Kota Kasablanka",
    "desktop-1440": "Erafone Grand Indonesia",
  };
  const name = names[info.project.name] ?? "Erafone Grand Indonesia";
  await loginAs(page, { id: 1001, firstName: "Test" });
  const { outlets } = (await (await page.request.get("/api/outlets")).json()) as {
    outlets: Array<{ id: string; storeName: string }>;
  };
  const outlet = outlets.find((o) => o.storeName === name);
  expect(outlet).toBeDefined();

  async function submit(total: number, status: "yes" | "no") {
    const slots = ["signage", "counter"] as const;
    const ids = [];
    for (const slot of slots) {
      const photo = await page.request.post("/api/media", {
        multipart: {
          kind: "photo",
          slot,
          file: { name: "shop.jpg", mimeType: "image/jpeg", buffer: createSampleJpegBuffer() },
        },
      });
      expect(photo.status()).toBe(201);
      ids.push((await photo.json()).id);
    }
    const response = await page.request.post("/api/visits", {
      data: {
        clientSubmissionId: randomUUID(),
        clientCreatedAt: new Date().toISOString(),
        outlet: { existingOutletId: outlet?.id },
        brandSlugs: ["samsung"],
        salesTotal: total,
        salesInstallment: status === "yes" ? 40 : 0,
        installmentStatus: status,
        providerSlugs: status === "yes" ? ["kredivo"] : [],
        photoMediaIds: ids,
      },
    });
    expect(response.status()).toBe(201);
    return (await response.json()).id as string;
  }

  const id = await submit(150, "no");
  await page.goto(`/ru/admin/visits?q=${encodeURIComponent(name)}`);
  await expect(page.getByRole("button", { name: "Фильтры", exact: true })).toHaveAttribute(
    "aria-expanded",
    "false",
  );
  await page.getByRole("button", { name: /150\+/ }).click();
  await expect(page).toHaveURL(/view=large/);
  await page.getByRole("button", { name: "Без рассрочки", exact: true }).click();
  await expect(page).toHaveURL(/view=potential/);

  const csv = async () => {
    const href = await page.getByRole("link", { name: "Экспорт CSV" }).getAttribute("href");
    if (!href) throw Error("missing CSV");
    return (await page.request.get(href)).text();
  };
  await expect.poll(csv).toContain(id);

  await page
    .getByRole("link", { name: new RegExp(name) })
    .first()
    .click();
  await expect(page).toHaveURL((url) => url.searchParams.get("visit") === id);
  await page.getByRole("button", { name: /Открыть фото 1/ }).click();
  const gallery = page.locator("dialog[open]");
  await expect(gallery).toContainText("1 / 2 · 1. Вывеска и вход");
  await page.keyboard.press("ArrowRight");
  await expect(gallery).toContainText("2 / 2 · 2. Прилавок и POS");
  await page.keyboard.press("Escape");
  await expect(gallery).toHaveCount(0);
  await expect(page.getByRole("heading", { name, exact: true })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator("[data-drawer-body]")).toHaveCount(0);

  // Latest visit now has active installments -> store leaves the cash-only potential view.
  await submit(150, "yes");
  await page.reload();
  await expect(page.getByText("По выбранным фильтрам визитов нет.")).toBeVisible();
  expect(await csv()).not.toContain(id);

  await submit(149, "no");
  await page.reload();
  await expect(page.getByText("По выбранным фильтрам визитов нет.")).toBeVisible();
});
