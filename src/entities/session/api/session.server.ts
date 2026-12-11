import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { and, eq, gt } from "drizzle-orm";
import { cookies } from "next/headers";
import { getServerEnv } from "@/shared/config";
import { getDb, sessions, users } from "@/shared/db";
import { SESSION_COOKIE_NAME, SESSION_RENEW_THRESHOLD_MS, SESSION_TTL_MS } from "../lib/cookie";
import type { CurrentSession } from "../model/types";

function hashSessionToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export async function createSession(userId: string, userAgent: string | null): Promise<string> {
  const token = randomBytes(32).toString("base64url");
  const tokenHash = hashSessionToken(token);
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);

  await getDb()
    .insert(sessions)
    .values({
      userId,
      tokenHash,
      userAgent: userAgent ? userAgent.slice(0, 255) : null,
      expiresAt,
    });

  return token;
}

export async function getCurrentSession(): Promise<CurrentSession | null> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!rawToken) return null;

  if (!getServerEnv().DATABASE_URL) return null;

  try {
    const db = getDb();
    const now = new Date();
    const tokenHash = hashSessionToken(rawToken);

    const rows = await db
      .select({
        sessionId: sessions.id,
        expiresAt: sessions.expiresAt,
        userId: users.id,
        telegramId: users.telegramId,
        firstName: users.firstName,
        lastName: users.lastName,
        username: users.username,
        photoUrl: users.photoUrl,
        role: users.role,
      })
      .from(sessions)
      .innerJoin(users, eq(sessions.userId, users.id))
      .where(
        and(
          eq(sessions.tokenHash, tokenHash),
          gt(sessions.expiresAt, now),
          eq(users.status, "active"),
        ),
      )
      .limit(1);

    const row = rows[0];
    if (!row) return null;

    if (row.expiresAt.getTime() - now.getTime() < SESSION_RENEW_THRESHOLD_MS) {
      await db
        .update(sessions)
        .set({
          expiresAt: new Date(now.getTime() + SESSION_TTL_MS),
          lastSeenAt: now,
        })
        .where(eq(sessions.id, row.sessionId));
    }

    return {
      user: {
        id: row.userId,
        telegramId: row.telegramId,
        firstName: row.firstName,
        lastName: row.lastName,
        username: row.username,
        photoUrl: row.photoUrl,
        role: row.role,
      },
    };
  } catch {
    return null;
  }
}

export async function getAdminSession(): Promise<CurrentSession | null> {
  const session = await getCurrentSession();
  if (session?.user.role !== "admin") return null;
  return session;
}

export async function revokeSession(token: string): Promise<void> {
  if (!token || !getServerEnv().DATABASE_URL) return;
  try {
    await getDb()
      .delete(sessions)
      .where(eq(sessions.tokenHash, hashSessionToken(token)));
  } catch {
    // Clearing the browser cookie still ends the user session even if the DB is unavailable.
  }
}
