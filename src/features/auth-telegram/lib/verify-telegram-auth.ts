import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";

const MAX_AUTH_AGE_SECONDS = 86_400;
const MAX_FUTURE_SKEW_SECONDS = 60;

const positiveInt = z
  .union([z.number(), z.string().regex(/^\d+$/).transform(Number)])
  .pipe(z.number().int().positive());

const integerField = z
  .union([
    z.number(),
    z
      .string()
      .regex(/^-?\d+$/)
      .transform(Number),
  ])
  .pipe(z.number().int());

const telegramAuthPayloadSchema = z.object({
  id: positiveInt,
  first_name: z.string().min(1),
  last_name: z.string().optional(),
  username: z.string().optional(),
  photo_url: z.string().url().optional(),
  auth_date: integerField,
  hash: z.string().regex(/^[0-9a-f]{64}$/i),
});

type TelegramAuthPayload = z.infer<typeof telegramAuthPayloadSchema>;

type VerifyTelegramAuthResult =
  | { ok: true; data: TelegramAuthPayload }
  | { ok: false; reason: "invalid" | "expired" };

export function verifyTelegramAuth(
  payload: unknown,
  botToken: string,
  nowSec: number = Math.floor(Date.now() / 1000),
): VerifyTelegramAuthResult {
  if (!payload || typeof payload !== "object" || Array.isArray(payload) || !botToken) {
    return { ok: false, reason: "invalid" };
  }

  const parsed = telegramAuthPayloadSchema.safeParse(payload);
  if (!parsed.success) {
    return { ok: false, reason: "invalid" };
  }

  const raw = payload as Record<string, unknown>;
  const dataCheckString = Object.keys(raw)
    .filter((key) => key !== "hash" && raw[key] !== null && raw[key] !== undefined)
    .sort()
    .map((key) => `${key}=${String(raw[key])}`)
    .join("\n");

  const secret = createHash("sha256").update(botToken).digest();
  const expectedHex = createHmac("sha256", secret).update(dataCheckString).digest("hex");
  const expectedBuf = Buffer.from(expectedHex, "utf8");
  const actualBuf = Buffer.from(parsed.data.hash.toLowerCase(), "utf8");

  if (expectedBuf.length !== actualBuf.length || !timingSafeEqual(expectedBuf, actualBuf)) {
    return { ok: false, reason: "invalid" };
  }

  const ageSec = nowSec - parsed.data.auth_date;
  if (ageSec > MAX_AUTH_AGE_SECONDS || ageSec < -MAX_FUTURE_SKEW_SECONDS) {
    return { ok: false, reason: "expired" };
  }

  return { ok: true, data: parsed.data };
}
