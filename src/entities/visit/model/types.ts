import type { LocalizedName } from "@/shared/db";
import type { GpsStatus } from "./gps";

export type ReviewStatus = "new" | "verified" | "flagged";
export type InstallmentAvailability = "yes" | "no" | "unknown";
export type VisitSalesSource = "pos" | "owner" | "staff" | "estimate";
export type InstallmentProviderType = "bnpl" | "multifinance" | "oem" | "bank_card" | "other";

export interface RecentVisitItem {
  id: string;
  outletName: string;
  mallName: string | null;
  createdAt: string;
  gpsStatus: GpsStatus;
  distanceM: number | null;
  photoCount: number;
  salesTotal: number;
  salesInstallment: number;
  reviewStatus: ReviewStatus;
  countryTimezone: string;
}

export interface AdminVisitListItem {
  id: string;
  createdAt: string;
  gpsStatus: GpsStatus;
  distanceM: number | null;
  reviewStatus: ReviewStatus;
  salesTotal: number;
  salesInstallment: number;
  isMultibrand: boolean;
  outletId: string;
  outletName: string;
  mallName: string | null;
  lat: number;
  lng: number;
  cityId: string;
  cityName: LocalizedName;
  agentName: string;
  agentUsername: string | null;
  brandNames: string[];
  photoCount: number;
  hasAudio: boolean;
  countryTimezone: string;
}

interface OutletVisitHistoryItem {
  id: string;
  createdAt: string;
  agentName: string;
  salesTotal: number;
  salesInstallment: number;
  reviewStatus: ReviewStatus;
}

export interface AdminVisitDetail extends AdminVisitListItem {
  outletLocationSource: string;
  outletVisits: OutletVisitHistoryItem[];
  address: string | null;
  floor: string | null;
  unitNo: string | null;
  gmapsUrl: string | null;
  salesSource: VisitSalesSource;
  installmentStatus: InstallmentAvailability;
  customBrandsText: string | null;
  customProvidersText: string | null;
  notes: string | null;
  audioLink: string | null;
  audioConsent: boolean;
  audioConsentAt: string | null;
  agentLat: number | null;
  agentLng: number | null;
  agentAccuracyM: number | null;
  gpsCapturedAt: string | null;
  clientCreatedAt: string;
  providers: Array<{ name: string; type: InstallmentProviderType }>;
  photos: Array<{ id: string }>;
  audio: { id: string; durationSec: number | null; consentLogged: boolean } | null;
}

export interface AdminVisitExportRow extends AdminVisitListItem {
  clientCreatedAt: string;
  countryIso: string;
  floor: string | null;
  unitNo: string | null;
  customBrandsText: string | null;
  installmentStatus: InstallmentAvailability;
  salesSource: VisitSalesSource;
  providerNames: string[];
  customProvidersText: string | null;
  audioConsent: boolean;
  notes: string | null;
}

export interface AdminFilterOptions {
  cities: Array<{
    id: string;
    nameI18n: LocalizedName;
    centerLat: number;
    centerLng: number;
    defaultZoom: number;
  }>;
  brands: Array<{ slug: string; name: string }>;
  providers: Array<{ slug: string; name: string }>;
  agents: Array<{ id: string; name: string; username: string | null }>;
}
