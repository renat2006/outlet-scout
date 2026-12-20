import "server-only";
import { and, asc, eq, inArray, isNull, sql } from "drizzle-orm";
import { cities, countries, getDb, outlets, visits } from "@/shared/db";
import type { OutletListItem } from "../model/types";

export async function listOutletsForCity(cityId: string): Promise<OutletListItem[]> {
  const db = getDb();
  const rows = await db
    .select({
      id: outlets.id,
      visited: inArray(outlets.id, db.select({ id: visits.outletId }).from(visits)).mapWith(
        Boolean,
      ),
      cityId: outlets.cityId,
      mallId: outlets.mallId,
      storeName: outlets.storeName,
      mallName: outlets.mallName,
      address: outlets.address,
      floor: outlets.floor,
      unitNo: outlets.unitNo,
      lat: sql<number>`ST_Y(${outlets.location})`,
      lng: sql<number>`ST_X(${outlets.location})`,
    })
    .from(outlets)
    .where(eq(outlets.cityId, cityId))
    .orderBy(asc(outlets.storeName));

  return rows.map((row) => ({
    ...row,
    lat: Number(row.lat),
    lng: Number(row.lng),
  }));
}

export async function listOutletsForAdminMap(cityId?: string): Promise<OutletListItem[]> {
  const db = getDb();
  const rows = await db
    .select({
      id: outlets.id,
      visited: inArray(outlets.id, db.select({ id: visits.outletId }).from(visits)).mapWith(
        Boolean,
      ),
      cityId: outlets.cityId,
      mallId: outlets.mallId,
      storeName: outlets.storeName,
      mallName: outlets.mallName,
      address: outlets.address,
      floor: outlets.floor,
      unitNo: outlets.unitNo,
      lat: sql<number>`ST_Y(${outlets.location})`,
      lng: sql<number>`ST_X(${outlets.location})`,
    })
    .from(outlets)
    .innerJoin(cities, eq(outlets.cityId, cities.id))
    .innerJoin(countries, eq(cities.countryId, countries.id))
    .where(
      cityId
        ? eq(outlets.cityId, cityId)
        : and(
            eq(cities.isActive, true),
            isNull(cities.archivedAt),
            eq(countries.isActive, true),
            isNull(countries.archivedAt),
          ),
    )
    .orderBy(asc(outlets.storeName));

  return rows.map((row) => ({
    ...row,
    lat: Number(row.lat),
    lng: Number(row.lng),
  }));
}
