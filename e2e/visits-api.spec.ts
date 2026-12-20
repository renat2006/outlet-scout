import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { createSampleJpegBuffer } from "./helpers/fixtures";
import { loginAs } from "./helpers/telegram";

const PROJECT_ID_OFFSET: Record<string, number> = {
  "android-small": 0,
  "iphone-13": 10,
  "ipad-mini": 20,
  "desktop-1440": 30,
};

test("media upload, visit submission with near GPS, idempotency, ownership, and validation", async ({
  browser,
  page,
}, testInfo) => {
  const offset = PROJECT_ID_OFFSET[testInfo.project.name] ?? 0;
  const ownerId = 3003 + offset;
  const otherId = 4004 + offset;

  await loginAs(page, { id: ownerId, firstName: "AgentOne", locale: "ru" });

  const outletsRes = await page.request.get("/api/outlets");
  expect(outletsRes.status()).toBe(200);
  const outletsBody = (await outletsRes.json()) as {
    outlets: Array<{ id: string; storeName: string; lat: number; lng: number }>;
  };
  const sumberRoxy = outletsBody.outlets.find((item) => item.storeName === "Sumber Roxy");
  expect(sumberRoxy).toBeDefined();
  if (!sumberRoxy) return;

  const iconRes = await page.request.get("/icons/192");
  expect(iconRes.status()).toBe(200);
  expect(iconRes.headers()["content-type"]).toContain("image/png");

  const tempUploadRes = await page.request.post("/api/media", {
    multipart: {
      kind: "photo",
      file: {
        name: "erase-me.jpg",
        mimeType: "image/jpeg",
        buffer: createSampleJpegBuffer(),
      },
    },
  });
  expect(tempUploadRes.status()).toBe(201);
  const tempUploaded = (await tempUploadRes.json()) as { id: string };
  const deletePendingRes = await page.request.delete(`/api/media/${tempUploaded.id}`);
  expect(deletePendingRes.status()).toBe(204);
  const afterDeleteRes = await page.request.get(`/api/media/${tempUploaded.id}`);
  expect(afterDeleteRes.status()).toBe(404);

  const uploadRes = await page.request.post("/api/media", {
    multipart: {
      kind: "photo",
      file: {
        name: "storefront.jpg",
        mimeType: "image/jpeg",
        buffer: createSampleJpegBuffer(),
      },
    },
  });
  expect(uploadRes.status()).toBe(201);
  const uploaded = (await uploadRes.json()) as { id: string; kind: string };
  expect(uploaded.kind).toBe("photo");

  const ownerMediaRes = await page.request.get(`/api/media/${uploaded.id}`);
  expect(ownerMediaRes.status()).toBe(200);
  expect(ownerMediaRes.headers()["x-content-type-options"]).toBe("nosniff");
  expect(ownerMediaRes.headers()["content-type"]).toBe("image/jpeg");

  const rangeRes = await page.request.get(`/api/media/${uploaded.id}`, {
    headers: { Range: "bytes=0-15" },
  });
  expect(rangeRes.status()).toBe(206);
  expect(rangeRes.headers()["content-range"]).toMatch(/^bytes 0-15\/\d+$/);

  const invalidRes = await page.request.post("/api/visits", {
    data: {
      clientSubmissionId: randomUUID(),
      clientCreatedAt: new Date().toISOString(),
      outlet: { existingOutletId: sumberRoxy.id },
      brandSlugs: ["samsung"],
      isMultibrand: false,
      salesTotal: 20,
      salesInstallment: 25,
      salesSource: "owner",
      providerSlugs: ["kredivo"],
      photoMediaIds: [uploaded.id],
    },
  });
  expect(invalidRes.status()).toBe(400);

  const submissionId = randomUUID();
  const validPayload = {
    clientSubmissionId: submissionId,
    clientCreatedAt: new Date().toISOString(),
    outlet: { existingOutletId: sumberRoxy.id },
    brandSlugs: ["samsung", "xiaomi"],
    isMultibrand: true,
    salesTotal: 120,
    salesInstallment: 50,
    salesSource: "owner",
    providerSlugs: ["kredivo"],
    photoMediaIds: [uploaded.id],
    agentLat: sumberRoxy.lat,
    agentLng: sumberRoxy.lng,
    agentAccuracyM: 12,
    gpsCapturedAt: new Date().toISOString(),
  };

  const createRes = await page.request.post("/api/visits", { data: validPayload });
  expect(createRes.status()).toBe(201);
  const created = (await createRes.json()) as {
    id: string;
    gpsStatus: string;
    distanceM: number;
  };
  expect(created.gpsStatus).toBe("near");
  expect(created.distanceM).toBeLessThanOrEqual(5);

  const duplicateRes = await page.request.post("/api/visits", { data: validPayload });
  expect(duplicateRes.status()).toBe(200);
  const duplicated = (await duplicateRes.json()) as {
    id: string;
    duplicate: boolean;
    gpsStatus: string;
    distanceM: number;
  };
  expect(duplicated).toMatchObject({
    id: created.id,
    duplicate: true,
    gpsStatus: "near",
    distanceM: created.distanceM,
  });

  // Attached visit media cannot be deleted via pending-media erase endpoint.
  const deleteAttachedRes = await page.request.delete(`/api/media/${uploaded.id}`);
  expect(deleteAttachedRes.status()).toBe(404);

  const otherContext = await browser.newContext();
  try {
    const otherPage = await otherContext.newPage();
    await loginAs(otherPage, { id: otherId, firstName: "AgentTwo", locale: "ru" });
    const forbiddenMediaRes = await otherPage.request.get(`/api/media/${uploaded.id}`);
    expect(forbiddenMediaRes.status()).toBe(404);
  } finally {
    await otherContext.close();
  }
});
