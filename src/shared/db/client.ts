import "server-only";
import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { getServerEnv } from "@/shared/config";
import * as schema from "./schema";

export type Database = PostgresJsDatabase<typeof schema>;

const globalForDb = globalThis as unknown as {
  __outletScoutDb?: Database;
};

export function getDb(): Database {
  if (globalForDb.__outletScoutDb) {
    return globalForDb.__outletScoutDb;
  }

  const url = getServerEnv().DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL is not configured");
  }

  const client = postgres(url, {
    max: 12,
    idle_timeout: 20,
  });

  const db = drizzle(client, { schema });
  globalForDb.__outletScoutDb = db;
  return db;
}
