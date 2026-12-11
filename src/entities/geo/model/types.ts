import type { LocalizedName } from "@/shared/db";

export interface CountrySummary {
  id: string;
  isoCode: string;
  nameI18n: LocalizedName;
  currency: string;
  defaultLocale: string;
  centerLat: number;
  centerLng: number;
  defaultZoom: number;
  isActive: boolean;
  archivedAt: string | null;
  cityCount: number;
}

export interface CitySummary {
  id: string;
  countryId: string;
  slug: string;
  nameI18n: LocalizedName;
  centerLat: number;
  centerLng: number;
  defaultZoom: number;
  isActive: boolean;
  archivedAt: string | null;
  outletCount: number;
}
