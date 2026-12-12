import "server-only";
import { and, asc, desc, eq, isNull, sql } from "drizzle-orm";
import { brands, cities, countries, getDb, installmentProviders, outlets } from "@/shared/db";
import type {
  AgentCityOption,
  CitySummary,
  CountryCatalog,
  CountryProviderSummary,
  CountrySummary,
} from "../model/types";

export async function listCountriesWithCityCounts(): Promise<CountrySummary[]> {
  const db = getDb();
  const rows = await db
    .select({
      id: countries.id,
      isoCode: countries.isoCode,
      nameI18n: countries.nameI18n,
      currency: countries.currency,
      defaultLocale: countries.defaultLocale,
      timezone: countries.timezone,
      centerLat: countries.centerLat,
      centerLng: countries.centerLng,
      defaultZoom: countries.defaultZoom,
      isActive: countries.isActive,
      archivedAt: countries.archivedAt,
      cityCount: sql<number>`count(${cities.id})::int`,
      activeCityCount: sql<number>`count(${cities.id}) filter (where ${cities.isActive} = true and ${cities.archivedAt} is null)::int`,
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

export async function listAgentCities(): Promise<AgentCityOption[]> {
  const db = getDb();
  return db
    .select({
      id: cities.id,
      slug: cities.slug,
      nameI18n: cities.nameI18n,
      countryId: countries.id,
      countryIso: countries.isoCode,
      countryNameI18n: countries.nameI18n,
      timezone: countries.timezone,
      centerLat: cities.centerLat,
      centerLng: cities.centerLng,
      defaultZoom: cities.defaultZoom,
    })
    .from(cities)
    .innerJoin(countries, eq(cities.countryId, countries.id))
    .where(
      and(
        eq(cities.isActive, true),
        isNull(cities.archivedAt),
        eq(countries.isActive, true),
        isNull(countries.archivedAt),
      ),
    )
    .orderBy(asc(countries.isoCode), asc(cities.slug));
}

export async function listCatalogForCountry(countryId: string): Promise<CountryCatalog> {
  const db = getDb();
  const [brandRows, providerRows] = await Promise.all([
    db
      .select({ id: brands.id, slug: brands.slug, name: brands.name })
      .from(brands)
      .where(eq(brands.isActive, true))
      .orderBy(asc(brands.sortOrder), asc(brands.name)),
    db
      .select({
        id: installmentProviders.id,
        slug: installmentProviders.slug,
        name: installmentProviders.name,
        type: installmentProviders.type,
      })
      .from(installmentProviders)
      .where(
        and(eq(installmentProviders.countryId, countryId), eq(installmentProviders.isActive, true)),
      )
      .orderBy(asc(installmentProviders.sortOrder), asc(installmentProviders.name)),
  ]);

  return {
    brands: brandRows,
    providers: providerRows,
  };
}

export async function listCountryProviders(countryId: string): Promise<CountryProviderSummary[]> {
  const db = getDb();
  return db
    .select({
      id: installmentProviders.id,
      countryId: installmentProviders.countryId,
      slug: installmentProviders.slug,
      name: installmentProviders.name,
      type: installmentProviders.type,
      isActive: installmentProviders.isActive,
    })
    .from(installmentProviders)
    .where(eq(installmentProviders.countryId, countryId))
    .orderBy(asc(installmentProviders.sortOrder), asc(installmentProviders.name));
}
