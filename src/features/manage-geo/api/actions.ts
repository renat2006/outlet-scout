"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import {
  buildNameI18n,
  cityInputSchema,
  countryInputSchema,
  type ProviderCategory,
  providerInputSchema,
} from "@/entities/geo";
import { getAdminSession } from "@/entities/session";
import { cities, countries, getDb, installmentProviders, SEED_PROVIDERS_ID } from "@/shared/db";
import type { GeoActionState, GeoFieldErrorCode } from "../model/action-state";

const uuidSchema = z.string().uuid();

function isPgUniqueViolation(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const candidate = error as { code?: unknown; cause?: { code?: unknown } };
  return candidate.code === "23505" || candidate.cause?.code === "23505";
}

function mapZodFieldErrors(
  error: z.ZodError,
  raw: Record<string, unknown>,
): Record<string, GeoFieldErrorCode> {
  const mapped: Record<string, GeoFieldErrorCode> = {};
  for (const issue of error.issues) {
    const key = typeof issue.path[0] === "string" ? issue.path[0] : null;
    if (!key || mapped[key]) continue;
    const rawVal = raw[key];
    const isBlank =
      rawVal === undefined ||
      rawVal === null ||
      (typeof rawVal === "string" && rawVal.trim() === "");
    mapped[key] = isBlank ? "required" : "invalid";
  }
  return mapped;
}

function formText(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

export async function saveCountry(
  _prevState: GeoActionState,
  formData: FormData,
): Promise<GeoActionState> {
  const session = await getAdminSession();
  if (!session) {
    return { ok: false, formError: "forbidden" };
  }

  const rawId = formText(formData, "id").trim();
  const id = rawId ? uuidSchema.safeParse(rawId) : null;
  if (id && !id.success) {
    return { ok: false, formError: "invalid" };
  }

  const rawInput = {
    isoCode: formText(formData, "isoCode"),
    nameEn: formText(formData, "nameEn"),
    nameId: formText(formData, "nameId"),
    nameRu: formText(formData, "nameRu"),
    currency: formText(formData, "currency"),
    defaultLocale: formText(formData, "defaultLocale"),
    timezone: formText(formData, "timezone"),
    centerLat: formText(formData, "centerLat"),
    centerLng: formText(formData, "centerLng"),
    defaultZoom: formText(formData, "defaultZoom"),
    isActive: formData.get("isActive") === "on",
  };

  const parsed = countryInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false,
      formError: "invalid",
      fieldErrors: mapZodFieldErrors(parsed.error, rawInput),
    };
  }

  const data = parsed.data;
  const nameI18n = buildNameI18n(data);
  const now = new Date();
  const db = getDb();

  try {
    if (id?.success) {
      const [updated] = await db
        .update(countries)
        .set({
          isoCode: data.isoCode,
          nameI18n,
          currency: data.currency,
          defaultLocale: data.defaultLocale,
          timezone: data.timezone,
          centerLat: data.centerLat,
          centerLng: data.centerLng,
          defaultZoom: data.defaultZoom,
          isActive: data.isActive,
          updatedAt: now,
        })
        .where(eq(countries.id, id.data))
        .returning({ id: countries.id, isoCode: countries.isoCode });

      if (!updated) {
        return { ok: false, formError: "invalid" };
      }

      revalidatePath("/[locale]/admin/geo", "page");
      return { ok: true, savedId: updated.id, savedIsoCode: updated.isoCode };
    }

    const [created] = await db
      .insert(countries)
      .values({
        isoCode: data.isoCode,
        nameI18n,
        currency: data.currency,
        defaultLocale: data.defaultLocale,
        timezone: data.timezone,
        centerLat: data.centerLat,
        centerLng: data.centerLng,
        defaultZoom: data.defaultZoom,
        isActive: data.isActive,
        updatedAt: now,
      })
      .returning({ id: countries.id, isoCode: countries.isoCode });

    revalidatePath("/[locale]/admin/geo", "page");
    return { ok: true, savedId: created?.id, savedIsoCode: created?.isoCode };
  } catch (error) {
    if (isPgUniqueViolation(error)) {
      return {
        ok: false,
        formError: "duplicate",
        fieldErrors: { isoCode: "duplicate" },
      };
    }
    throw error;
  }
}

export async function setCountryArchived(
  id: string,
  archived: boolean,
): Promise<{ ok: boolean; error?: "forbidden" | "invalid" }> {
  const session = await getAdminSession();
  if (!session) {
    return { ok: false, error: "forbidden" };
  }

  const parsedId = uuidSchema.safeParse(id);
  if (!parsedId.success) {
    return { ok: false, error: "invalid" };
  }

  const now = new Date();
  await getDb()
    .update(countries)
    .set({
      archivedAt: archived ? now : null,
      isActive: !archived,
      updatedAt: now,
    })
    .where(eq(countries.id, parsedId.data));

  revalidatePath("/[locale]/admin/geo", "page");
  return { ok: true };
}

const REGIONAL_DEFAULT_PROVIDERS: ReadonlyArray<{
  slug: string;
  name: string;
  type: ProviderCategory;
  sortOrder: number;
}> = [
  { slug: "kredivo", name: "Kredivo", type: "bnpl", sortOrder: 10 },
  { slug: "spaylater", name: "SPayLater", type: "bnpl", sortOrder: 20 },
  { slug: "atome", name: "Atome", type: "bnpl", sortOrder: 30 },
  { slug: "home-credit", name: "Home Credit", type: "multifinance", sortOrder: 40 },
  { slug: "aeon-credit", name: "AEON Credit", type: "multifinance", sortOrder: 50 },
  { slug: "samsung-finance-plus", name: "Samsung Finance+", type: "oem", sortOrder: 60 },
  { slug: "payjoy", name: "PayJoy", type: "oem", sortOrder: 70 },
  { slug: "bank-cc-installment", name: "Credit Card 0%", type: "bank_card", sortOrder: 80 },
];

export async function addCountryProvider(
  countryId: string,
  name: string,
  type: ProviderCategory,
): Promise<{ ok: boolean; error?: "forbidden" | "invalid" }> {
  const session = await getAdminSession();
  if (!session) {
    return { ok: false, error: "forbidden" };
  }

  const parsed = providerInputSchema.safeParse({ countryId, name, type });
  if (!parsed.success) {
    return { ok: false, error: "invalid" };
  }

  const now = new Date();
  await getDb()
    .insert(installmentProviders)
    .values({
      countryId: parsed.data.countryId,
      slug: parsed.data.slug,
      name: parsed.data.name,
      type: parsed.data.type,
      sortOrder: 100,
      isActive: true,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: [installmentProviders.countryId, installmentProviders.slug],
      set: {
        name: parsed.data.name,
        type: parsed.data.type,
        isActive: true,
        updatedAt: now,
      },
    });

  revalidatePath("/[locale]/admin/geo", "page");
  revalidatePath("/[locale]/visit/new", "page");
  return { ok: true };
}

export async function toggleCountryProviderActive(
  providerId: string,
  isActive: boolean,
): Promise<{ ok: boolean; error?: "forbidden" | "invalid" }> {
  const session = await getAdminSession();
  if (!session) {
    return { ok: false, error: "forbidden" };
  }

  const parsedId = uuidSchema.safeParse(providerId);
  if (!parsedId.success) {
    return { ok: false, error: "invalid" };
  }

  await getDb()
    .update(installmentProviders)
    .set({ isActive, updatedAt: new Date() })
    .where(eq(installmentProviders.id, parsedId.data));

  revalidatePath("/[locale]/admin/geo", "page");
  revalidatePath("/[locale]/visit/new", "page");
  return { ok: true };
}

export async function seedCountryPresetProviders(
  countryId: string,
  isoCode: string,
): Promise<{ ok: boolean; error?: "forbidden" | "invalid" }> {
  const session = await getAdminSession();
  if (!session) {
    return { ok: false, error: "forbidden" };
  }

  const parsedId = uuidSchema.safeParse(countryId);
  if (!parsedId.success) {
    return { ok: false, error: "invalid" };
  }

  const preset =
    isoCode.trim().toUpperCase() === "ID" ? SEED_PROVIDERS_ID : REGIONAL_DEFAULT_PROVIDERS;
  const now = new Date();

  await getDb()
    .insert(installmentProviders)
    .values(
      preset.map((item) => ({
        countryId: parsedId.data,
        slug: item.slug,
        name: item.name,
        type: item.type,
        sortOrder: item.sortOrder,
        isActive: true,
        updatedAt: now,
      })),
    )
    .onConflictDoNothing({
      target: [installmentProviders.countryId, installmentProviders.slug],
    });

  revalidatePath("/[locale]/admin/geo", "page");
  revalidatePath("/[locale]/visit/new", "page");
  return { ok: true };
}

export async function saveCity(
  _prevState: GeoActionState,
  formData: FormData,
): Promise<GeoActionState> {
  const session = await getAdminSession();
  if (!session) {
    return { ok: false, formError: "forbidden" };
  }

  const rawId = formText(formData, "id").trim();
  const id = rawId ? uuidSchema.safeParse(rawId) : null;
  if (id && !id.success) {
    return { ok: false, formError: "invalid" };
  }

  const rawInput = {
    countryId: formText(formData, "countryId"),
    slug: formText(formData, "slug"),
    nameEn: formText(formData, "nameEn"),
    nameId: formText(formData, "nameId"),
    nameRu: formText(formData, "nameRu"),
    centerLat: formText(formData, "centerLat"),
    centerLng: formText(formData, "centerLng"),
    defaultZoom: formText(formData, "defaultZoom"),
    isActive: formData.get("isActive") === "on",
  };

  const parsed = cityInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false,
      formError: "invalid",
      fieldErrors: mapZodFieldErrors(parsed.error, rawInput),
    };
  }

  const data = parsed.data;
  const nameI18n = buildNameI18n(data);
  const now = new Date();
  const db = getDb();

  try {
    if (id?.success) {
      const [updated] = await db
        .update(cities)
        .set({
          slug: data.slug,
          nameI18n,
          centerLat: data.centerLat,
          centerLng: data.centerLng,
          defaultZoom: data.defaultZoom,
          isActive: data.isActive,
          updatedAt: now,
        })
        .where(eq(cities.id, id.data))
        .returning({ id: cities.id });

      if (!updated) {
        return { ok: false, formError: "invalid" };
      }

      revalidatePath("/[locale]/admin/geo", "page");
      return { ok: true, savedId: updated.id };
    }

    const [created] = await db
      .insert(cities)
      .values({
        countryId: data.countryId,
        slug: data.slug,
        nameI18n,
        centerLat: data.centerLat,
        centerLng: data.centerLng,
        defaultZoom: data.defaultZoom,
        isActive: data.isActive,
        updatedAt: now,
      })
      .returning({ id: cities.id });

    revalidatePath("/[locale]/admin/geo", "page");
    return { ok: true, savedId: created?.id };
  } catch (error) {
    if (isPgUniqueViolation(error)) {
      return {
        ok: false,
        formError: "duplicate",
        fieldErrors: { slug: "duplicate" },
      };
    }
    throw error;
  }
}

export async function setCityArchived(
  id: string,
  archived: boolean,
): Promise<{ ok: boolean; error?: "forbidden" | "invalid" }> {
  const session = await getAdminSession();
  if (!session) {
    return { ok: false, error: "forbidden" };
  }

  const parsedId = uuidSchema.safeParse(id);
  if (!parsedId.success) {
    return { ok: false, error: "invalid" };
  }

  const now = new Date();
  await getDb()
    .update(cities)
    .set({
      archivedAt: archived ? now : null,
      isActive: !archived,
      updatedAt: now,
    })
    .where(eq(cities.id, parsedId.data));

  revalidatePath("/[locale]/admin/geo", "page");
  return { ok: true };
}
