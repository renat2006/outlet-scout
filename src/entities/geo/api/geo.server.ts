import "server-only";
import { asc, desc, eq, sql } from "drizzle-orm";
import { cities, countries, getDb, outlets } from "@/shared/db";
import type { CitySummary, CountrySummary } from "../model/types";

export async function listCountriesWithCityCounts(): Promise<CountrySummary[]> {
  const db = getDb();
  const rows = await db
    .select({
      id: countries.id,
      isoCode: countries.isoCode,
      nameI18n: countries.nameI18n,
      currency: countries.currency,
      defaultLocale: countries.defaultLocale,
      centerLat: countries.centerLat,
      centerLng: countries.centerLng,
      defaultZoom: countries.defaultZoom,
      isActive: countries.isActive,
      archivedAt: countries.archivedAt,
      cityCount: sql<number>`count(${cities.id})::int`,
    })
    .from(countries)
    .leftJoin(cities, eq(cities.countryId, countries.id))
    .groupBy(countries.id)
    .orderBy(
      asc(sql`${countries.archivedAt} is not null`),
      desc(countries.isActive),
      asc(countries.isoCode),
    );

  return rows.map((row) => ({
    ...row,
    archivedAt: row.archivedAt ? row.archivedAt.toISOString() : null,
  }));
}

export async function listCitiesWithOutletCounts(countryId: string): Promise<CitySummary[]> {
  const db = getDb();
  const rows = await db
    .select({
      id: cities.id,
      countryId: cities.countryId,
      slug: cities.slug,
      nameI18n: cities.nameI18n,
      centerLat: cities.centerLat,
      centerLng: cities.centerLng,
      defaultZoom: cities.defaultZoom,
      isActive: cities.isActive,
      archivedAt: cities.archivedAt,
      outletCount: sql<number>`count(${outlets.id})::int`,
    })
    .from(cities)
    .leftJoin(outlets, eq(outlets.cityId, cities.id))
    .where(eq(cities.countryId, countryId))
    .groupBy(cities.id)
    .orderBy(asc(sql`${cities.archivedAt} is not null`), desc(cities.isActive), asc(cities.slug));

  return rows.map((row) => ({
    ...row,
    archivedAt: row.archivedAt ? row.archivedAt.toISOString() : null,
  }));
}
