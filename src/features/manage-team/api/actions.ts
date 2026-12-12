"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getAdminSession } from "@/entities/session";
import type { TeamUserRole, TeamUserStatus } from "@/entities/user";
import { getServerEnv } from "@/shared/config";
import { getDb, sessions, users } from "@/shared/db";

const uuidSchema = z.string().uuid();
const roleSchema = z.enum(["agent", "admin"]);
const statusSchema = z.enum(["active", "blocked"]);

type TeamActionError = "forbidden" | "invalid" | "selfAction" | "bootstrapProtected";

export async function setTeamUserRole(
  targetUserId: string,
  nextRole: TeamUserRole,
): Promise<{ ok: true } | { ok: false; error: TeamActionError }> {
  const session = await getAdminSession();
  if (!session) {
    return { ok: false, error: "forbidden" };
  }

  const parsedId = uuidSchema.safeParse(targetUserId);
  const parsedRole = roleSchema.safeParse(nextRole);
  if (!parsedId.success || !parsedRole.success) {
    return { ok: false, error: "invalid" };
  }

  if (parsedId.data === session.user.id) {
    return { ok: false, error: "selfAction" };
  }

  const db = getDb();
  const [target] = await db
    .select({ id: users.id, telegramId: users.telegramId })
    .from(users)
    .where(eq(users.id, parsedId.data))
    .limit(1);

  if (!target) {
    return { ok: false, error: "invalid" };
  }

  if (
    parsedRole.data === "agent" &&
    getServerEnv().ADMIN_TELEGRAM_IDS.has(String(target.telegramId))
  ) {
    return { ok: false, error: "bootstrapProtected" };
  }

  await db
    .update(users)
    .set({
      role: parsedRole.data,
      updatedAt: new Date(),
    })
    .where(eq(users.id, parsedId.data));

  revalidatePath("/[locale]/admin/team", "page");
  return { ok: true };
}

export async function setTeamUserStatus(
  targetUserId: string,
  nextStatus: TeamUserStatus,
): Promise<{ ok: true } | { ok: false; error: TeamActionError }> {
  const session = await getAdminSession();
  if (!session) {
    return { ok: false, error: "forbidden" };
  }

  const parsedId = uuidSchema.safeParse(targetUserId);
  const parsedStatus = statusSchema.safeParse(nextStatus);
  if (!parsedId.success || !parsedStatus.success) {
    return { ok: false, error: "invalid" };
  }

  if (parsedId.data === session.user.id) {
    return { ok: false, error: "selfAction" };
  }

  const db = getDb();
  const [target] = await db
    .select({ id: users.id, telegramId: users.telegramId })
    .from(users)
    .where(eq(users.id, parsedId.data))
    .limit(1);

  if (!target) {
    return { ok: false, error: "invalid" };
  }

  if (
    parsedStatus.data === "blocked" &&
    getServerEnv().ADMIN_TELEGRAM_IDS.has(String(target.telegramId))
  ) {
    return { ok: false, error: "bootstrapProtected" };
  }

  await db.transaction(async (tx) => {
    await tx
      .update(users)
      .set({
        status: parsedStatus.data,
        updatedAt: new Date(),
      })
      .where(eq(users.id, parsedId.data));

    if (parsedStatus.data === "blocked") {
      await tx.delete(sessions).where(eq(sessions.userId, parsedId.data));
    }
  });

  revalidatePath("/[locale]/admin/team", "page");
  return { ok: true };
}
