import { z } from "zod";
import type { LocalizedName } from "@/shared/db";
import { isValidTimeZone } from "@/shared/lib";

const optionalShortText = z.preprocess(
  (value) => (typeof value === "string" && value.trim() === "" ? undefined : value),
  z.string().trim().max(80).optional(),
);

function numberFromInput(min: number, max: number, integer = false) {
  const base = integer
    ? z.coerce.number().int().min(min).max(max)
    : z.coerce.number().finite().min(min).max(max);
  return z.preprocess(
    (value) => (typeof value === "string" && value.trim() === "" ? undefined : value),
    base,
  );
}

function optionalNumberFromInput(min: number, max: number) {
  return z.preprocess(
    (value) =>
      value === null || value === undefined || (typeof value === "string" && value.trim() === "")
        ? undefined
        : value,
    z.coerce.number().finite().min(min).max(max).optional(),
  );
}

const checkboxBoolean = z.preprocess((value) => {
  if (typeof value === "boolean") return value;
  if (typeof value === "string") return value === "on" || value === "true" || value === "1";
  return false;
}, z.boolean());

export const countryInputSchema = z.object({
  isoCode: z
    .string()
    .trim()
    .transform((v) => v.toUpperCase())
    .pipe(z.string().regex(/^[A-Z]{2}$/)),
  nameEn: z.string().trim().min(1).max(80),
  nameId: optionalShortText,
  nameRu: optionalShortText,
  currency: z
    .string()
    .trim()
    .transform((v) => v.toUpperCase())
    .pipe(z.string().regex(/^[A-Z]{3}$/)),
  defaultLocale: z.enum(["en", "id", "ru"]),
  timezone: z
    .string()
    .trim()
    .min(1)
    .max(64)
    .default("Asia/Jakarta")
    .refine((value) => isValidTimeZone(value), {
      message: "Invalid IANA timezone",
    }),
  centerLat: numberFromInput(-90, 90),
  centerLng: numberFromInput(-180, 180),
  defaultZoom: numberFromInput(2, 18, true),
  isActive: checkboxBoolean,
});

export type CountryInput = z.infer<typeof countryInputSchema>;

export function slugifyCityName(name: string): string {
  return name
    .trim()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export const cityInputSchema = z
  .object({
    countryId: z.string().uuid(),
    slug: z
      .string()
      .trim()
      .transform((v) => v.toLowerCase()),
    nameEn: z.string().trim().min(1).max(80),
    nameId: optionalShortText,
    nameRu: optionalShortText,
    centerLat: numberFromInput(-90, 90),
    centerLng: numberFromInput(-180, 180),
    bboxSouth: optionalNumberFromInput(-90, 90),
    bboxNorth: optionalNumberFromInput(-90, 90),
    bboxWest: optionalNumberFromInput(-180, 180),
    bboxEast: optionalNumberFromInput(-180, 180),
    defaultZoom: numberFromInput(3, 18, true),
    isActive: checkboxBoolean,
  })
  .transform((data) => ({
    ...data,
    slug: data.slug || slugifyCityName(data.nameEn),
  }))
  .refine((data) => /^[a-z0-9]+(-[a-z0-9]+)*$/.test(data.slug), {
    message: "Invalid slug",
    path: ["slug"],
  });

export type CityInput = z.infer<typeof cityInputSchema>;

export const providerCategorySchema = z.enum(["bnpl", "multifinance", "oem", "bank_card", "other"]);

export const providerInputSchema = z
  .object({
    countryId: z.string().uuid(),
    name: z.string().trim().min(1).max(80),
    type: providerCategorySchema,
  })
  .transform((data) => ({
    ...data,
    slug: slugifyCityName(data.name),
  }))
  .refine((data) => data.slug.length >= 2 && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(data.slug), {
    message: "Invalid provider name",
    path: ["name"],
  });

export const brandInputSchema = z
  .object({
    name: z.string().trim().min(1).max(60),
  })
  .transform((data) => ({
    name: data.name,
    slug: slugifyCityName(data.name),
  }))
  .refine((data) => data.slug.length >= 2 && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(data.slug), {
    message: "Invalid brand name",
    path: ["name"],
  });

export function buildNameI18n(input: {
  nameEn: string;
  nameId?: string;
  nameRu?: string;
}): LocalizedName {
  return {
    en: input.nameEn,
    ...(input.nameId ? { id: input.nameId } : {}),
    ...(input.nameRu ? { ru: input.nameRu } : {}),
  };
}

export function localizedName(nameI18n: LocalizedName, locale: string): string {
  if (locale === "id" && nameI18n.id) return nameI18n.id;
  if (locale === "ru" && nameI18n.ru) return nameI18n.ru;
  return nameI18n.en;
}
