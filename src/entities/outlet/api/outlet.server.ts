import "server-only";
import { asc, eq, sql } from "drizzle-orm";
import { getDb, outlets } from "@/shared/db";
import type { OutletListItem } from "../model/types";

export async function listOutletsForCity(cityId: string): Promise<OutletListItem[]> {
  const db = getDb();
  return db
    .select({
      id: outlets.id,
      cityId: outlets.cityId,
      storeName: outlets.storeName,
      mallName: outlets.mallName,
      floor: outlets.floor,
      unitNo: outlets.unitNo,
      lat: sql<number>`ST_Y(${outlets.location})`,
      lng: sql<number>`ST_X(${outlets.location})`,
    })
    .from(outlets)
    .where(eq(outlets.cityId, cityId))
    .orderBy(asc(outlets.storeName));
}
