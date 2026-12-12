import "server-only";
import { and, eq, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { getServerEnv } from "@/shared/config";
import * as schema from "./schema";
import { brands, cities, countries, installmentProviders, outlets } from "./schema";
import {
  SEED_BRANDS,
  SEED_CITY,
  SEED_COUNTRY,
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
        .onConflictDoUpdate({
          target: brands.slug,
          set: {
            name: sql`excluded.name`,
            sortOrder: sql`excluded.sort_order`,
            updatedAt: new Date(),
          },
        });

      await tx
        .insert(installmentProviders)
        .values(
          SEED_PROVIDERS_ID.map((provider) => ({
            ...provider,
            countryId: country.id,
            isActive: true,
          })),
        )
        .onConflictDoUpdate({
          target: [installmentProviders.countryId, installmentProviders.slug],
          set: {
            name: sql`excluded.name`,
            type: sql`excluded.type`,
            sortOrder: sql`excluded.sort_order`,
            updatedAt: new Date(),
          },
        });

      await tx
        .insert(outlets)
        .values(
          SEED_JAKARTA_OUTLETS.map((outlet) => ({
            cityId: city.id,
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

      await tx
        .update(outlets)
        .set({ floor: "Lantai 3", updatedAt: new Date() })
        .where(and(eq(outlets.seedKey, "maujual-mall-ambasador"), eq(outlets.floor, "LG")));
    });
  } finally {
    await client.end();
  }
}
