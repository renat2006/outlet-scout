import "server-only";
import { and, asc, desc, eq, isNull, sql } from "drizzle-orm";
import {
  brands,
  cities,
  countries,
  getDb,
  installmentProviders,
  malls,
  outlets,
} from "@/shared/db";
import { brandInputSchema, providerInputSchema } from "../model/schemas";
import type {
  AgentCityOption,
  BrandOption,
  CitySummary,
  CountryCatalog,
  CountryProviderSummary,
  CountrySummary,
  MallOption,
  ProviderCategory,
  ProviderOption,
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
      bboxSouth: cities.bboxSouth,
      bboxNorth: cities.bboxNorth,
      bboxWest: cities.bboxWest,
      bboxEast: cities.bboxEast,
      defaultZoom: cities.defaultZoom,
      isActive: cities.isActive,
      archivedAt: cities.archivedAt,
      mallCount: sql<number>`count(distinct ${malls.id})::int`,
      outletCount: sql<number>`count(distinct ${outlets.id})::int`,
    })
    .from(cities)
    .leftJoin(malls, eq(malls.cityId, cities.id))
    .leftJoin(outlets, eq(outlets.cityId, cities.id))
    .where(eq(cities.countryId, countryId))
    .groupBy(cities.id)
    .orderBy(asc(sql`${cities.archivedAt} is not null`), desc(cities.isActive), asc(cities.slug));

  return rows.map((row) => ({
    ...row,
    archivedAt: row.archivedAt ? row.archivedAt.toISOString() : null,
  }));
}

export async function listMallsForCity(cityId: string): Promise<MallOption[]> {
  const db = getDb();
  const rows = await db
    .select({
      id: malls.id,
      cityId: malls.cityId,
      slug: malls.slug,
      name: malls.name,
      address: malls.address,
      lat: sql<number>`ST_Y(${malls.location})`,
      lng: sql<number>`ST_X(${malls.location})`,
      outletCount: sql<number>`count(${outlets.id})::int`,
    })
    .from(malls)
    .leftJoin(outlets, eq(outlets.mallId, malls.id))
    .where(eq(malls.cityId, cityId))
    .groupBy(malls.id)
    .orderBy(desc(sql`count(${outlets.id})`), asc(malls.name));

  return rows.map((row) => ({
    ...row,
    lat: Number(row.lat),
    lng: Number(row.lng),
    outletCount: Number(row.outletCount ?? 0),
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
      bboxSouth: cities.bboxSouth,
      bboxNorth: cities.bboxNorth,
      bboxWest: cities.bboxWest,
      bboxEast: cities.bboxEast,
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

export async function upsertCatalogBrand(rawName: string): Promise<BrandOption | null> {
  const parsed = brandInputSchema.safeParse({ name: rawName });
  if (!parsed.success) return null;

  const db = getDb();
  const [existing] = await db
    .select({ id: brands.id, slug: brands.slug, name: brands.name, isActive: brands.isActive })
    .from(brands)
    .where(eq(brands.slug, parsed.data.slug))
    .limit(1);

  if (existing) {
    if (!existing.isActive) {
      await db
        .update(brands)
        .set({ isActive: true, updatedAt: new Date() })
        .where(eq(brands.id, existing.id));
    }
    return { id: existing.id, slug: existing.slug, name: existing.name };
  }

  const [created] = await db
    .insert(brands)
    .values({
      slug: parsed.data.slug,
      name: parsed.data.name,
      sortOrder: 200,
      isActive: true,
    })
    .onConflictDoUpdate({
      target: brands.slug,
      set: { isActive: true, updatedAt: new Date() },
    })
    .returning({ id: brands.id, slug: brands.slug, name: brands.name });

  return created ?? null;
}

export async function upsertCatalogProvider(params: {
  countryId: string;
  name: string;
  type?: ProviderCategory;
}): Promise<ProviderOption | null> {
  const parsed = providerInputSchema.safeParse({
    countryId: params.countryId,
    name: params.name,
    type: params.type ?? "other",
  });
  if (!parsed.success) return null;

  const db = getDb();
  const [existing] = await db
    .select({
      id: installmentProviders.id,
      slug: installmentProviders.slug,
      name: installmentProviders.name,
      type: installmentProviders.type,
      isActive: installmentProviders.isActive,
    })
    .from(installmentProviders)
    .where(
      and(
        eq(installmentProviders.countryId, parsed.data.countryId),
        eq(installmentProviders.slug, parsed.data.slug),
      ),
    )
    .limit(1);

  if (existing) {
    if (!existing.isActive) {
      await db
        .update(installmentProviders)
        .set({ isActive: true, updatedAt: new Date() })
        .where(eq(installmentProviders.id, existing.id));
    }
    return {
      id: existing.id,
      slug: existing.slug,
      name: existing.name,
      type: existing.type,
    };
  }

  const [created] = await db
    .insert(installmentProviders)
    .values({
      countryId: parsed.data.countryId,
      slug: parsed.data.slug,
      name: parsed.data.name,
      type: parsed.data.type,
      sortOrder: 150,
      isActive: true,
    })
    .onConflictDoUpdate({
      target: [installmentProviders.countryId, installmentProviders.slug],
      set: { isActive: true, updatedAt: new Date() },
    })
    .returning({
      id: installmentProviders.id,
      slug: installmentProviders.slug,
      name: installmentProviders.name,
      type: installmentProviders.type,
    });

  return created ?? null;
}
