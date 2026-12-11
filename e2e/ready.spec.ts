import { expect, test } from "@playwright/test";

test("GET /api/ready reports healthy database after migrations", async ({ request }) => {
  const response = await request.get("/api/ready");
  expect(response.status()).toBe(200);
  const body = await response.json();
  expect(body).toEqual({ status: "ok", db: "ok" });
});
