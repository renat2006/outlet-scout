import "server-only";
import path from "node:path";
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";
import { getServerEnv } from "@/shared/config";

export async function runMigrations(): Promise<void> {
  const url = getServerEnv().DATABASE_URL;
  if (!url) {
    console.warn("[db] DATABASE_URL is not set; skipping migrations");
    return;
  }

  const client = postgres(url, { max: 1 });
  try {
    await migrate(drizzle(client), {
      migrationsFolder: path.join(process.cwd(), "drizzle"),
    });
  } finally {
    await client.end();
  }
}
