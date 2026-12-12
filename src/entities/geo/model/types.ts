import type { LocalizedName } from "@/shared/db";

export interface CountrySummary {
  id: string;
  isoCode: string;
  nameI18n: LocalizedName;
  currency: string;
  defaultLocale: string;
  timezone: string;
  centerLat: number;
  centerLng: number;
  defaultZoom: number;
  isActive: boolean;
  archivedAt: string | null;
  cityCount: number;
  activeCityCount: number;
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

export interface AgentCityOption {
  id: string;
  slug: string;
  nameI18n: LocalizedName;
  countryId: string;
  countryIso: string;
  countryNameI18n: LocalizedName;
  timezone: string;
  centerLat: number;
  centerLng: number;
  defaultZoom: number;
}

export interface BrandOption {
  id: string;
  slug: string;
  name: string;
}

export type ProviderCategory = "bnpl" | "multifinance" | "oem" | "bank_card" | "other";

export interface ProviderOption {
  id: string;
  slug: string;
  name: string;
  type: ProviderCategory;
}

export interface CountryProviderSummary {
  id: string;
  countryId: string;
  slug: string;
  name: string;
  type: ProviderCategory;
  isActive: boolean;
}

export interface CountryCatalog {
  brands: BrandOption[];
  providers: ProviderOption[];
}
