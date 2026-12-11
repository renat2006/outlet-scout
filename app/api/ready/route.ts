import { sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getServerEnv } from "@/shared/config";
import { getDb } from "@/shared/db";

export const dynamic = "force-dynamic";

const HEADERS = {
  "Cache-Control": "no-store",
};

export async function GET() {
  if (!getServerEnv().DATABASE_URL) {
    return NextResponse.json(
      { status: "error", db: "unconfigured" },
      { status: 503, headers: HEADERS },
    );
  }

  try {
    const db = getDb();
    await db.execute(sql`select 1`);
    return NextResponse.json({ status: "ok", db: "ok" }, { status: 200, headers: HEADERS });
  } catch {
    return NextResponse.json(
      { status: "error", db: "unreachable" },
      { status: 503, headers: HEADERS },
    );
  }
}
