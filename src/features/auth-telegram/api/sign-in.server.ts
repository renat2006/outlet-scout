import "server-only";
import { createSession } from "@/entities/session";
import { getServerEnv } from "@/shared/config";
import { getDb, users } from "@/shared/db";
import { verifyTelegramAuth } from "../lib/verify-telegram-auth";

type SignInResult =
  | { ok: true; token: string }
  | { ok: false; code: "unconfigured" | "invalid" | "expired" | "blocked" };

export async function signInWithTelegram(
  payload: unknown,
  userAgent: string | null,
): Promise<SignInResult> {
  const env = getServerEnv();
  if (!env.TELEGRAM_BOT_TOKEN || !env.DATABASE_URL) {
    return { ok: false, code: "unconfigured" };
  }

  const verified = verifyTelegramAuth(payload, env.TELEGRAM_BOT_TOKEN);
  if (!verified.ok) {
    return { ok: false, code: verified.reason };
  }

  const { data } = verified;
  const now = new Date();
  const isAdmin = env.ADMIN_TELEGRAM_IDS.has(String(data.id));

  const db = getDb();
  const [user] = await db
    .insert(users)
    .values({
      telegramId: data.id,
      firstName: data.first_name,
      lastName: data.last_name ?? null,
      username: data.username ?? null,
      photoUrl: data.photo_url ?? null,
      role: isAdmin ? "admin" : "agent",
      status: "active",
      lastLoginAt: now,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: users.telegramId,
      set: {
        firstName: data.first_name,
        lastName: data.last_name ?? null,
        username: data.username ?? null,
        photoUrl: data.photo_url ?? null,
        lastLoginAt: now,
        updatedAt: now,
        ...(isAdmin ? { role: "admin" as const } : {}),
      },
    })
    .returning({
      id: users.id,
      status: users.status,
    });

  if (!user) {
    return { ok: false, code: "invalid" };
  }

  if (user.status === "blocked") {
    return { ok: false, code: "blocked" };
  }

  const token = await createSession(user.id, userAgent);
  return { ok: true, token };
}
