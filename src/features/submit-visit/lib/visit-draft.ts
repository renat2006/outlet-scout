import { VISIT_DRAFT_STORAGE_NAME } from "@/shared/lib";
import type { DraftPhotoSlot } from "./draft-media-idb";

export { VISIT_DRAFT_STORAGE_NAME };

const MAX_DRAFT_AGE_MS = 7 * 24 * 60 * 60 * 1000;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const VALID_SLOTS = new Set<DraftPhotoSlot>(["signage", "counter", "extra"]);

export interface DraftNewMall {
  name: string;
  address: string;
  lat: string;
  lng: string;
  osmId?: string;
}

interface VisitDraftPhoto {
  mediaId: string;
  slot: DraftPhotoSlot;
}

interface VisitDraftPendingPhoto {
  localId: string;
  slot: DraftPhotoSlot;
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
  version: 2;
  savedAt: string;
  userId?: string;
  submissionId: string;
  cityId: string;
  venueType: "mall" | "street";
  selectedMallId: string;
  newMall: DraftNewMall | null;
  selectedOutletId: string;
  storeName: string;
  floor: string;
  unitNo: string;
  streetAddress: string;
  streetLat: string;
  streetLng: string;
  streetOsmId?: string;
  selectedBrandSlugs: string[];
  salesTotal: string;
  salesInstallment: string;
  noInstallments: boolean;
  selectedProviderSlugs: string[];
  notes: string;
  audioLink: string;
  pendingSubmit?: boolean;
  queuedAt?: string | null;
  photos: VisitDraftPhoto[];
  pendingPhotos: VisitDraftPendingPhoto[];
  audio: VisitDraftAudio | null;
  pendingAudio: VisitDraftPendingAudio | null;
}

function asString(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

function asIsoDateOrNull(value: unknown): string | null | undefined {
  if (value === undefined) return undefined;
  if (value === null) return null;
  if (typeof value !== "string") return undefined;
  return Number.isFinite(Date.parse(value)) ? value : undefined;
}

function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === "string" && item.length > 0);
}

function parseNewMall(value: unknown): DraftNewMall | null {
  if (!value || typeof value !== "object") return null;
  const raw = value as Record<string, unknown>;
  const name = asString(raw.name).trim();
  const lat = asString(raw.lat).trim();
  const lng = asString(raw.lng).trim();
  if (!name || !lat || !lng) return null;
  const osmId = asString(raw.osmId).trim();
  return {
    name,
    address: asString(raw.address),
    lat,
    lng,
    ...(osmId ? { osmId } : {}),
  };
}

export function loadVisitDraft(nowMs = Date.now(), currentUserId?: string): VisitDraft | null {
  if (typeof window === "undefined") return null;
  try {
    const rawText = window.localStorage.getItem(VISIT_DRAFT_STORAGE_NAME);
    if (!rawText) return null;

    const parsed = JSON.parse(rawText) as Record<string, unknown> | null;
    if (!parsed || typeof parsed !== "object") return null;
    if (parsed.version !== 2) return null;

    const draftUserId =
      typeof parsed.userId === "string" && UUID_RE.test(parsed.userId) ? parsed.userId : undefined;
    if (draftUserId && currentUserId && draftUserId !== currentUserId) {
      clearVisitDraft();
      return null;
    }

    const savedAt = asString(parsed.savedAt);
    const savedMs = Date.parse(savedAt);
    if (!Number.isFinite(savedMs) || nowMs - savedMs > MAX_DRAFT_AGE_MS) {
      return null;
    }

    const submissionId = asString(parsed.submissionId);
    const cityId = asString(parsed.cityId);
    if (!UUID_RE.test(submissionId) || !cityId) return null;

    const venueType = parsed.venueType === "street" ? "street" : "mall";
    const pendingSubmit =
      typeof parsed.pendingSubmit === "boolean" ? parsed.pendingSubmit : undefined;
    const queuedAt = asIsoDateOrNull(parsed.queuedAt);
    const streetOsmId = asString(parsed.streetOsmId).trim();

    const photos: VisitDraftPhoto[] = Array.isArray(parsed.photos)
      ? parsed.photos
          .filter((item): item is { mediaId: string; slot?: unknown } => {
            if (!item || typeof item !== "object") return false;
            const candidate = (item as Record<string, unknown>).mediaId;
            return typeof candidate === "string" && UUID_RE.test(candidate);
          })
          .slice(0, 5)
          .map((item) => ({
            mediaId: item.mediaId,
            slot: VALID_SLOTS.has(item.slot as DraftPhotoSlot)
              ? (item.slot as DraftPhotoSlot)
              : "extra",
          }))
      : [];

    const pendingPhotos: VisitDraftPendingPhoto[] = Array.isArray(parsed.pendingPhotos)
      ? parsed.pendingPhotos
          .filter((item): item is { localId: string; slot?: unknown } => {
            if (!item || typeof item !== "object") return false;
            const candidate = (item as Record<string, unknown>).localId;
            return typeof candidate === "string" && UUID_RE.test(candidate);
          })
          .slice(0, Math.max(0, 5 - photos.length))
          .map((item) => ({
            localId: item.localId,
            slot: VALID_SLOTS.has(item.slot as DraftPhotoSlot)
              ? (item.slot as DraftPhotoSlot)
              : "extra",
          }))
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
      version: 2,
      savedAt,
      ...(draftUserId ? { userId: draftUserId } : {}),
      submissionId,
      cityId,
      venueType,
      selectedMallId: asString(parsed.selectedMallId),
      newMall: parseNewMall(parsed.newMall),
      selectedOutletId: asString(parsed.selectedOutletId),
      storeName: asString(parsed.storeName),
      floor: asString(parsed.floor),
      unitNo: asString(parsed.unitNo),
      streetAddress: asString(parsed.streetAddress),
      streetLat: asString(parsed.streetLat),
      streetLng: asString(parsed.streetLng),
      ...(streetOsmId ? { streetOsmId } : {}),
      selectedBrandSlugs: asStringArray(parsed.selectedBrandSlugs),
      salesTotal: asString(parsed.salesTotal),
      salesInstallment: asString(parsed.salesInstallment),
      noInstallments: Boolean(parsed.noInstallments),
      selectedProviderSlugs: asStringArray(parsed.selectedProviderSlugs),
      notes: asString(parsed.notes),
      audioLink: asString(parsed.audioLink),
      ...(pendingSubmit !== undefined ? { pendingSubmit } : {}),
      ...(queuedAt !== undefined ? { queuedAt } : {}),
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
