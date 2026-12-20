import "server-only";
import { and, eq, isNull, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { getServerEnv } from "@/shared/config";
import * as schema from "./schema";
import { brands, cities, countries, installmentProviders, malls, outlets } from "./schema";
import {
  SEED_BRANDS,
  SEED_CITY,
  SEED_COUNTRY,
  SEED_JAKARTA_MALLS,
  SEED_JAKARTA_OUTLETS,
  SEED_PROVIDERS_ID,
} from "./seed-data";

export async function seedReferenceData(): Promise<void> {
  const url = getServerEnv().DATABASE_URL;
  if (!url) {
    console.warn("[db] DATABASE_URL is not set; skipping reference seed");
    return;
  }

  const client = postgres(url, { max: 1 });
  const db = drizzle(client, { schema });

  try {
    await db.transaction(async (tx) => {
      await tx
        .insert(countries)
        .values(SEED_COUNTRY)
        .onConflictDoNothing({ target: countries.isoCode });

      const [country] = await tx
        .select({ id: countries.id })
        .from(countries)
        .where(eq(countries.isoCode, SEED_COUNTRY.isoCode))
        .limit(1);

      if (!country) {
        throw new Error(`Seed country ${SEED_COUNTRY.isoCode} could not be resolved`);
      }

      await tx
        .insert(cities)
        .values({ ...SEED_CITY, countryId: country.id })
        .onConflictDoNothing({ target: [cities.countryId, cities.slug] });

      await tx
        .update(cities)
        .set({
          bboxSouth: SEED_CITY.bboxSouth,
          bboxNorth: SEED_CITY.bboxNorth,
          bboxWest: SEED_CITY.bboxWest,
          bboxEast: SEED_CITY.bboxEast,
        })
        .where(
          and(
            eq(cities.countryId, country.id),
            eq(cities.slug, SEED_CITY.slug),
            isNull(cities.bboxSouth),
          ),
        );

      const [city] = await tx
        .select({ id: cities.id })
        .from(cities)
        .where(and(eq(cities.countryId, country.id), eq(cities.slug, SEED_CITY.slug)))
        .limit(1);

      if (!city) {
        throw new Error(`Seed city ${SEED_CITY.slug} could not be resolved`);
      }

      await tx
        .insert(brands)
        .values(SEED_BRANDS.map((brand) => ({ ...brand, isActive: true })))
        .onConflictDoNothing({ target: brands.slug });

      await tx
        .insert(installmentProviders)
        .values(
          SEED_PROVIDERS_ID.map((provider) => ({
            ...provider,
            countryId: country.id,
            isActive: true,
          })),
        )
        .onConflictDoNothing({
          target: [installmentProviders.countryId, installmentProviders.slug],
        });

      await tx
        .insert(malls)
        .values(
          SEED_JAKARTA_MALLS.map((mall) => ({
            cityId: city.id,
            slug: mall.slug,
            name: mall.name,
            address: mall.address,
            location: { x: mall.lng, y: mall.lat },
            source: "seed",
          })),
        )
        .onConflictDoNothing({ target: [malls.cityId, malls.slug] });

      const cityMalls = await tx
        .select({ id: malls.id, name: malls.name })
        .from(malls)
        .where(eq(malls.cityId, city.id));
      const mallIdByLowerName = new Map(
        cityMalls.map((item) => [item.name.trim().toLowerCase(), item.id]),
      );

      await tx
        .insert(outlets)
        .values(
          SEED_JAKARTA_OUTLETS.map((outlet) => ({
            cityId: city.id,
            mallId: mallIdByLowerName.get(outlet.mallName.trim().toLowerCase()) ?? null,
            seedKey: outlet.slug,
            storeName: outlet.storeName,
            mallName: outlet.mallName,
            floor: outlet.floor,
            unitNo: outlet.unitNo,
            address: outlet.address,
            // PostGIS geometry(point, 4326) in xy mode expects x = longitude, y = latitude.
            location: { x: outlet.lng, y: outlet.lat },
            gmapsUrl: `https://www.google.com/maps/search/?api=1&query=${outlet.gmapsQuery}`,
            locationSource: "seed",
          })),
        )
        .onConflictDoNothing({ target: outlets.seedKey });

      // Backfill mall_id for any existing outlets matching known malls by name.
      await tx.execute(sql`
        UPDATE ${outlets} AS o
        SET mall_id = m.id
        FROM ${malls} AS m
        WHERE o.mall_id IS NULL
          AND o.city_id = m.city_id
          AND o.mall_name IS NOT NULL
          AND lower(trim(o.mall_name)) = lower(trim(m.name))
      `);
    });
  } finally {
    await client.end();
  }
}
