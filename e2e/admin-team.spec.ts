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
}

test("unauthenticated /ru/admin/team redirects to /ru", async ({ page }) => {
  await page.goto("/ru/admin/team", { waitUntil: "networkidle" });
  await expect(page).toHaveURL(/\/ru$/);
});

test("admin manages team roles, blocks/revokes session & unblocks agent, and filters visits by agent", async ({
  browser,
  page,
  isMobile,
}, testInfo) => {
  const offset = PROJECT_ID_OFFSET[testInfo.project.name] ?? 0;
  const agentId = 8008 + offset;
  const agentName = `TeamAgent${offset}`;

  const agentContext = await browser.newContext();
  const agentPage = await agentContext.newPage();

  try {
    await loginAs(agentPage, {
      id: agentId,
      firstName: agentName,
      username: `team_agent_${offset}`,
      locale: "ru",
    });

    await agentPage.goto("/ru/admin/team");
    await expect(agentPage).toHaveURL(/\/ru\/app$/);

    const outletsRes = await agentPage.request.get("/api/outlets");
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
          name: `team-${testInfo.project.name}.jpg`,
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
        brandSlugs: ["samsung"],
        isMultibrand: false,
        salesTotal: 90,
        salesInstallment: 30,
        salesSource: "staff",
        providerSlugs: ["kredivo"],
        photoMediaIds: [uploaded.id],
      },
    });
    expect(visitRes.status()).toBe(201);

    await loginAs(page, { id: 1001, firstName: "Test", username: "test_admin", locale: "ru" });
    await page.getByRole("link", { name: "Команда" }).click();
    await expect(page).toHaveURL(/\/ru\/admin\/team$/);
    await expect(page.getByRole("heading", { name: "Команда" })).toBeVisible();

    const selfRow = page.getByRole("listitem").filter({ hasText: "ID 1001" });
    await expect(selfRow).toContainText("Вы");

    const agentRow = page.getByRole("listitem").filter({ hasText: `ID ${agentId}` });
    await expect(agentRow).toBeVisible();
    await expect(agentRow).toContainText(agentName);
    await assertResponsiveAndA11y(page, isMobile);

    await agentRow.getByRole("button", { name: "Сделать админом" }).click();
    await expect(agentRow.getByRole("button", { name: "Сделать агентом" })).toBeVisible();
    await expect(agentRow).toContainText("Администратор");

    await agentRow.getByRole("button", { name: "Сделать агентом" }).click();
    await expect(agentRow.getByRole("button", { name: "Сделать админом" })).toBeVisible();
    await expect(agentRow).toContainText("Полевой агент");

    await agentRow.getByRole("button", { name: "Заблокировать" }).click();
    await agentRow.getByRole("button", { name: "Подтвердить" }).click();
    await expect(agentRow).toContainText("Заблокирован");

    // Blocked agent's session is revoked immediately.
    await agentPage.goto("/ru/app");
    await expect(agentPage).toHaveURL(/\/ru$/);

    await agentRow.getByRole("button", { name: "Разблокировать" }).click();
    await expect(agentRow).not.toContainText("Заблокирован");

    const visitCountLink = agentRow.getByRole("link", { name: /1 визит/ });
    await expect(visitCountLink).toBeVisible();
    await visitCountLink.click();
    await expect(page).toHaveURL(/\/ru\/admin\/visits\?agent=[0-9a-f-]{36}$/);
    await expect(page.getByRole("link", { name: /Sumber Roxy/ }).first()).toBeVisible();
  } finally {
    await agentContext.close();
  }
});
