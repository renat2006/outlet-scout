import "server-only";
import { and, asc, desc, eq, ilike, or, type SQL, sql } from "drizzle-orm";
import { getServerEnv } from "@/shared/config";
import { getDb, users, visits } from "@/shared/db";
import type { TeamStats, TeamUserFilters, TeamUserSummary } from "../model/types";

function escapeIlikePattern(raw: string): string {
  return `%${raw.replace(/[%_\\]/g, "\\$&")}%`;
}

export async function getTeamStats(): Promise<TeamStats> {
  const [row] = await getDb()
    .select({
      total: sql<number>`count(*)::int`,
      admins: sql<number>`count(*) filter (where ${users.role} = 'admin' and ${users.status} = 'active')::int`,
      agents: sql<number>`count(*) filter (where ${users.role} = 'agent' and ${users.status} = 'active')::int`,
      blocked: sql<number>`count(*) filter (where ${users.status} = 'blocked')::int`,
    })
    .from(users);

  return {
    total: Number(row?.total ?? 0),
    admins: Number(row?.admins ?? 0),
    agents: Number(row?.agents ?? 0),
    blocked: Number(row?.blocked ?? 0),
  };
}

export async function listTeamUsers(filters: TeamUserFilters = {}): Promise<TeamUserSummary[]> {
  const db = getDb();
  const bootstrapIds = getServerEnv().ADMIN_TELEGRAM_IDS;
  const conditions: SQL[] = [];

  if (filters.role) {
    conditions.push(eq(users.role, filters.role));
  }
  if (filters.status) {
    conditions.push(eq(users.status, filters.status));
  }
  if (filters.q) {
    const pattern = escapeIlikePattern(filters.q);
    const searchCond = or(
      ilike(users.firstName, pattern),
      ilike(users.lastName, pattern),
      ilike(users.username, pattern),
      sql`${users.telegramId}::text ilike ${pattern}`,
    );
    if (searchCond) {
      conditions.push(searchCond);
    }
  }

  const rows = await db
    .select({
      id: users.id,
      telegramId: users.telegramId,
      firstName: users.firstName,
      lastName: users.lastName,
      username: users.username,
      photoUrl: users.photoUrl,
      role: users.role,
      status: users.status,
      lastLoginAt: users.lastLoginAt,
      createdAt: users.createdAt,
      visitCount: sql<number>`count(${visits.id})::int`,
      lastVisitAt: sql<Date | string | null>`max(${visits.createdAt})`,
    })
    .from(users)
    .leftJoin(visits, eq(visits.agentId, users.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .groupBy(users.id)
    .orderBy(
      asc(sql`${users.status} = 'blocked'`),
      desc(sql`${users.role} = 'admin'`),
      desc(users.lastLoginAt),
    )
    .limit(500);

  return rows.map((row) => {
    const parsedLastVisit =
      row.lastVisitAt instanceof Date
        ? row.lastVisitAt.toISOString()
        : typeof row.lastVisitAt === "string"
          ? new Date(row.lastVisitAt).toISOString()
          : null;

    return {
      id: row.id,
      telegramId: Number(row.telegramId),
      firstName: row.firstName,
      lastName: row.lastName,
      username: row.username,
      photoUrl: row.photoUrl,
      role: row.role,
      status: row.status,
      isBootstrapAdmin: bootstrapIds.has(String(row.telegramId)),
      visitCount: Number(row.visitCount ?? 0),
      lastVisitAt: parsedLastVisit,
      lastLoginAt: row.lastLoginAt.toISOString(),
      createdAt: row.createdAt.toISOString(),
    };
  });
}
