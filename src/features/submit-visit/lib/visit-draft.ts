import type { NewOutletDraft } from "../ui/OutletStep";
import type { SalesSource } from "../ui/SalesStep";

export const VISIT_DRAFT_STORAGE_NAME = "outlet-scout:visit-draft:v1";

const MAX_DRAFT_AGE_MS = 7 * 24 * 60 * 60 * 1000;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const VALID_SALES_SOURCES = new Set<SalesSource>(["pos", "owner", "staff", "estimate"]);
const VALID_LOCATION_SOURCES = new Set<NewOutletDraft["locationSource"]>([
  "agent_gmaps",
  "agent_gps",
  "agent_manual",
]);

interface VisitDraftPhoto {
  mediaId: string;
}

interface VisitDraftPendingPhoto {
  localId: string;
}

interface VisitDraftAudio {
  mediaId: string;
  durationSec?: number;
}

interface VisitDraftPendingAudio {
  localId: string;
  durationSec?: number;
}

export interface VisitDraft {
  version: 1;
  savedAt: string;
  step: 1 | 2 | 3;
  submissionId: string;
  cityId: string;
  outletMode: "existing" | "new";
  selectedOutletId: string;
  newOutlet: NewOutletDraft;
  selectedBrandSlugs: string[];
  customBrandsText: string;
  isMultibrand: boolean;
  multibrandTouched: boolean;
  salesTotal: string;
  salesInstallment: string;
  salesSource: SalesSource;
  selectedProviderSlugs: string[];
  customProvidersText: string;
  notes: string;
  audioLink: string;
  audioConsent: boolean;
  photos: VisitDraftPhoto[];
  pendingPhotos: VisitDraftPendingPhoto[];
  audio: VisitDraftAudio | null;
  pendingAudio: VisitDraftPendingAudio | null;
}

function asString(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === "string" && item.length > 0);
}

function parseNewOutlet(value: unknown): NewOutletDraft {
  const raw = value && typeof value === "object" ? (value as Record<string, unknown>) : {};
  const loc = asString(raw.locationSource, "agent_manual") as NewOutletDraft["locationSource"];
  return {
    storeName: asString(raw.storeName),
    mallName: asString(raw.mallName),
    floor: asString(raw.floor),
    unitNo: asString(raw.unitNo),
    lat: asString(raw.lat),
    lng: asString(raw.lng),
    gmapsUrl: asString(raw.gmapsUrl),
    locationSource: VALID_LOCATION_SOURCES.has(loc) ? loc : "agent_manual",
  };
}

export function loadVisitDraft(nowMs = Date.now()): VisitDraft | null {
  if (typeof window === "undefined") return null;
  try {
    const rawText = window.localStorage.getItem(VISIT_DRAFT_STORAGE_NAME);
    if (!rawText) return null;

    const parsed = JSON.parse(rawText) as Record<string, unknown> | null;
    if (!parsed || typeof parsed !== "object") return null;
    if (parsed.version !== 1) return null;

    const savedAt = asString(parsed.savedAt);
    const savedMs = Date.parse(savedAt);
    if (!Number.isFinite(savedMs) || nowMs - savedMs > MAX_DRAFT_AGE_MS) {
      return null;
    }

    const submissionId = asString(parsed.submissionId);
    const cityId = asString(parsed.cityId);
    if (!UUID_RE.test(submissionId) || !cityId) return null;

    const step = parsed.step;
    if (step !== 1 && step !== 2 && step !== 3) return null;

    const outletMode = parsed.outletMode === "new" ? "new" : "existing";
    const rawSource = asString(parsed.salesSource, "estimate") as SalesSource;
    const salesSource: SalesSource = VALID_SALES_SOURCES.has(rawSource) ? rawSource : "estimate";

    const photos: VisitDraftPhoto[] = Array.isArray(parsed.photos)
      ? parsed.photos
          .filter((item): item is { mediaId: string } => {
            if (!item || typeof item !== "object") return false;
            const candidate = (item as Record<string, unknown>).mediaId;
            return typeof candidate === "string" && UUID_RE.test(candidate);
          })
          .slice(0, 10)
          .map((item) => ({ mediaId: item.mediaId }))
      : [];

    const pendingPhotos: VisitDraftPendingPhoto[] = Array.isArray(parsed.pendingPhotos)
      ? parsed.pendingPhotos
          .filter((item): item is { localId: string } => {
            if (!item || typeof item !== "object") return false;
            const candidate = (item as Record<string, unknown>).localId;
            return typeof candidate === "string" && UUID_RE.test(candidate);
          })
          .slice(0, Math.max(0, 10 - photos.length))
          .map((item) => ({ localId: item.localId }))
      : [];

    let audio: VisitDraftAudio | null = null;
    if (parsed.audio && typeof parsed.audio === "object") {
      const candidate = parsed.audio as Record<string, unknown>;
      if (typeof candidate.mediaId === "string" && UUID_RE.test(candidate.mediaId)) {
        const dur =
          typeof candidate.durationSec === "number" &&
          Number.isFinite(candidate.durationSec) &&
          candidate.durationSec >= 0
            ? candidate.durationSec
            : undefined;
        audio =
          dur !== undefined
            ? { mediaId: candidate.mediaId, durationSec: dur }
            : { mediaId: candidate.mediaId };
      }
    }

    let pendingAudio: VisitDraftPendingAudio | null = null;
    if (!audio && parsed.pendingAudio && typeof parsed.pendingAudio === "object") {
      const candidate = parsed.pendingAudio as Record<string, unknown>;
      if (typeof candidate.localId === "string" && UUID_RE.test(candidate.localId)) {
        const dur =
          typeof candidate.durationSec === "number" &&
          Number.isFinite(candidate.durationSec) &&
          candidate.durationSec >= 0
            ? candidate.durationSec
            : undefined;
        pendingAudio =
          dur !== undefined
            ? { localId: candidate.localId, durationSec: dur }
            : { localId: candidate.localId };
      }
    }

    return {
      version: 1,
      savedAt,
      step,
      submissionId,
      cityId,
      outletMode,
      selectedOutletId: asString(parsed.selectedOutletId),
      newOutlet: parseNewOutlet(parsed.newOutlet),
      selectedBrandSlugs: asStringArray(parsed.selectedBrandSlugs),
      customBrandsText: asString(parsed.customBrandsText),
      isMultibrand: Boolean(parsed.isMultibrand),
      multibrandTouched: Boolean(parsed.multibrandTouched),
      salesTotal: asString(parsed.salesTotal),
      salesInstallment: asString(parsed.salesInstallment),
      salesSource,
      selectedProviderSlugs: asStringArray(parsed.selectedProviderSlugs),
      customProvidersText: asString(parsed.customProvidersText),
      notes: asString(parsed.notes),
      audioLink: asString(parsed.audioLink),
      audioConsent: Boolean(parsed.audioConsent),
      photos,
      pendingPhotos,
      audio,
      pendingAudio,
    };
  } catch {
    return null;
  }
}

export function saveVisitDraft(draft: VisitDraft): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(VISIT_DRAFT_STORAGE_NAME, JSON.stringify(draft));
  } catch {
    // Ignore storage quota or private-browsing errors so the form stays usable.
  }
}

export function clearVisitDraft(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(VISIT_DRAFT_STORAGE_NAME);
  } catch {
    // Ignore storage errors on cleanup.
  }
}
