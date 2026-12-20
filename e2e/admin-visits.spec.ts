import { randomUUID } from "node:crypto";
import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import { createSampleJpegBuffer } from "./helpers/fixtures";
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
      'button:not([disabled]), a[href], select, input:not([type="hidden"]):not([type="radio"]):not([type="checkbox"])',
    );
    const count = await interactive.count();
    for (let i = 0; i < count; i++) {
      const el = interactive.nth(i);
      if (!(await el.isVisible())) continue;
      const insideMap = await el.evaluate((node) =>
        Boolean(node.closest('[data-testid="visits-map"]')),
      );
      if (insideMap) continue;
      const box = await el.boundingBox();
      expect(box).not.toBeNull();
      if (box) {
        expect(box.width).toBeGreaterThanOrEqual(44);
        expect(box.height).toBeGreaterThanOrEqual(44);
      }
    }
  }

  const axeResults = await new AxeBuilder({ page }).exclude('[data-testid="visits-map"]').analyze();
  const blocking = axeResults.violations.filter(
    (v) => v.impact === "serious" || v.impact === "critical",
  );
  expect(blocking).toEqual([]);
}

test("unauthenticated /ru/admin/visits redirects to /ru", async ({ page }) => {
  await page.goto("/ru/admin/visits", { waitUntil: "networkidle" });
  await expect(page).toHaveURL(/\/ru$/);
});

test("admin inspects visits list, opens drawer with photo & GPS, updates review status; non-admin is blocked", async ({
  browser,
  page,
  isMobile,
}, testInfo) => {
  const offset = PROJECT_ID_OFFSET[testInfo.project.name] ?? 0;
  // The external map alone can take up to 25 seconds before the drawer checks.
  test.setTimeout(60_000);
  const agentId = 6006 + offset;
  const uniqueNote = `admin-e2e-${testInfo.project.name}-${randomUUID().slice(0, 8)}`;

  const agentContext = await browser.newContext();
  const agentPage = await agentContext.newPage();
  let createdVisitId = "";

  try {
    await loginAs(agentPage, { id: agentId, firstName: "AuditAgent", locale: "ru" });

    // Non-admin cannot open /ru/admin/visits or export CSV.
    await agentPage.goto("/ru/admin/visits");
    await expect(agentPage).toHaveURL(/\/ru\/app$/);
    const agentCsvRes = await agentPage.request.get("/api/visits/export");
    expect(agentCsvRes.status()).toBe(403);

    const outletsRes = await agentPage.request.get("/api/outlets");
    expect(outletsRes.status()).toBe(200);
    const outletsBody = (await outletsRes.json()) as {
      outlets: Array<{ id: string; storeName: string; lat: number; lng: number }>;
    };
    const sumberRoxy = outletsBody.outlets.find((item) => item.storeName === "Sumber Roxy");
    expect(sumberRoxy).toBeDefined();
    if (!sumberRoxy) return;

    const uploadRes = await agentPage.request.post("/api/media", {
      multipart: {
        kind: "photo",
        file: {
          name: `admin-e2e-${testInfo.project.name}.jpg`,
          mimeType: "image/jpeg",
          buffer: createSampleJpegBuffer(),
        },
      },
    });
    expect(uploadRes.status()).toBe(201);
    const uploaded = (await uploadRes.json()) as { id: string };

    const visitRes = await agentPage.request.post("/api/visits", {
      data: {
        clientSubmissionId: randomUUID(),
        clientCreatedAt: new Date().toISOString(),
        outlet: { existingOutletId: sumberRoxy.id },
        brandSlugs: ["samsung", "xiaomi"],
        isMultibrand: true,
        salesTotal: 120,
        salesInstallment: 50,
        salesSource: "owner",
        providerSlugs: ["kredivo"],
        notes: uniqueNote,
        photoMediaIds: [uploaded.id],
        agentLat: sumberRoxy.lat,
        agentLng: sumberRoxy.lng,
        agentAccuracyM: 12,
        gpsCapturedAt: new Date().toISOString(),
      },
    });
    expect(visitRes.status()).toBe(201);
    const created = (await visitRes.json()) as { id: string };
    createdVisitId = created.id;
    const updated = (await (await agentPage.request.get("/api/outlets")).json()) as {
      outlets: Array<{ id: string; visited: boolean }>;
    };
    expect(updated.outlets.find((item) => item.id === sumberRoxy.id)?.visited).toBe(true);
  } finally {
    await agentContext.close();
  }

  await loginAs(page, { id: 1001, firstName: "Test", username: "test_admin", locale: "ru" });
  await page.goto("/ru/admin/visits?q=Sumber");

  await expect(page.getByRole("heading", { name: "Визиты и карта" })).toBeVisible();
  await expect(page.getByText("Покрытие точек")).toBeVisible();
  await expect(page.getByRole("link", { name: "Экспорт CSV" })).toBeVisible();

  const csvRes = await page.request.get("/api/visits/export?q=Sumber&locale=ru");
  expect(csvRes.status()).toBe(200);
  expect(csvRes.headers()["content-type"]).toContain("text/csv");
  const csvText = await csvRes.text();
  expect(csvText).toContain("visit_id,submitted_at_market");
  expect(csvText).toContain("Sumber Roxy");
  expect(csvText).toContain(uniqueNote);

  const firstRow = page.getByRole("link", { name: /Sumber Roxy/ }).first();
  await expect(firstRow).toBeVisible();
  const mapRegion = page.getByTestId("visits-map");
  await expect(mapRegion).toBeAttached();
  if (isMobile) {
    await page.getByText("Карта", { exact: true }).click();
    await expect(mapRegion).toBeVisible();
    await expect(mapRegion).toHaveAttribute("data-map-state", /ready|failed/, { timeout: 25_000 });
    const mobileMapState = await mapRegion.getAttribute("data-map-state");
    console.log(`[e2e:${testInfo.project.name}] visits-map state=${mobileMapState}`);
    await page.getByText("Список", { exact: true }).click();
    await expect(firstRow).toBeVisible();
  } else {
    const workerRes = await page.request.get("/vendor/maplibre-gl-worker.mjs");
    expect(workerRes.status()).toBe(200);
    expect(workerRes.headers()["content-type"]).toMatch(/javascript/);

    await expect(mapRegion).toBeVisible();
    await expect(mapRegion).toHaveAttribute("data-map-state", /ready|failed/, { timeout: 25_000 });
    const desktopMapState = await mapRegion.getAttribute("data-map-state");
    console.log(`[e2e:${testInfo.project.name}] visits-map state=${desktopMapState}`);
  }
  await assertResponsiveAndA11y(page, isMobile);

  await firstRow.click();
  await expect(page).toHaveURL(/visit=/);
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Sumber Roxy" })).toBeVisible();

  await page.goto(`/ru/admin/visits?q=Sumber&visit=${createdVisitId}`);
  const drawer = page.getByRole("dialog");
  await expect(drawer).toBeVisible();
  await expect(drawer.getByRole("heading", { name: "Sumber Roxy" })).toBeVisible();
  await expect(drawer.getByText(uniqueNote)).toBeVisible();
  await expect(drawer.locator('img[src^="/api/media/"]').first()).toBeVisible();
  await expect(drawer.getByText(/На точке/)).toBeVisible();
  await expect(drawer.getByText(/GMT\+7|WIB/).first()).toBeVisible();
  await assertResponsiveAndA11y(page, isMobile);

  const verifiedButton = drawer.getByRole("button", { name: "Проверен", exact: true });
  await verifiedButton.click();
  await expect(verifiedButton).toHaveAttribute("aria-pressed", "true");

  await page.reload();
  const reloadedDrawer = page.getByRole("dialog");
  await expect(reloadedDrawer.getByRole("heading", { name: "Sumber Roxy" })).toBeVisible();
  await expect(
    reloadedDrawer.getByRole("button", { name: "Проверен", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");

  await page.keyboard.press("Escape");
  await expect(page).not.toHaveURL(/visit=/);
  await expect(page.getByRole("dialog")).toHaveCount(0);
});
