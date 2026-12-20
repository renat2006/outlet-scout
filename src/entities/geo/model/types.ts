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
  bboxSouth: number | null;
  bboxNorth: number | null;
  bboxWest: number | null;
  bboxEast: number | null;
  defaultZoom: number;
  isActive: boolean;
  archivedAt: string | null;
  mallCount: number;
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
  bboxSouth: number | null;
  bboxNorth: number | null;
  bboxWest: number | null;
  bboxEast: number | null;
  defaultZoom: number;
}

export interface MallOption {
  id: string;
  cityId: string;
  slug: string;
  name: string;
  address: string | null;
  lat: number;
  lng: number;
  outletCount: number;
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

export interface CitySearchCandidate {
  osmId: string;
  nameEn: string;
  nameId: string;
  nameRu: string;
  displayName: string;
  slug: string;
  centerLat: number;
  centerLng: number;
  bboxSouth: number;
  bboxNorth: number;
  bboxWest: number;
  bboxEast: number;
  defaultZoom: number;
}

export interface PlaceSearchCandidate {
  source: "db_mall" | "db_outlet" | "osm";
  kind: "mall" | "store";
  existingId?: string;
  osmId?: string;
  name: string;
  address: string | null;
  mallId?: string | null;
  mallName?: string | null;
  floor?: string | null;
  unitNo?: string | null;
  visited?: boolean;
  lat: number;
  lng: number;
}

export interface ReverseLookupResult {
  nearestMall: MallOption | null;
  nearestMallDistanceM: number | null;
  nearestOutletId: string | null;
  placeName: string | null;
  address: string | null;
}
