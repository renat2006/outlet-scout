import { beforeEach, describe, expect, it } from "vitest";
import {
  clearVisitDraft,
  loadVisitDraft,
  saveVisitDraft,
  VISIT_DRAFT_STORAGE_NAME,
  type VisitDraft,
} from "./visit-draft";

const VALID_SUBMISSION_ID = "11111111-2222-4333-8444-555555555555";
const VALID_CITY_ID = "22222222-3333-4444-8555-666666666666";
const VALID_MALL_ID = "99999999-8888-4777-8666-555555555555";
const VALID_PHOTO_ID = "33333333-4444-4555-8666-777777777777";
const VALID_AUDIO_ID = "44444444-5555-4666-8777-888888888888";
const VALID_PENDING_ID = "66666666-7777-4888-8999-aaaaaaaaaaaa";

function sampleDraft(overrides: Partial<VisitDraft> = {}): VisitDraft {
  return {
    version: 2,
    savedAt: "2026-12-12T01:00:00.000Z",
    submissionId: VALID_SUBMISSION_ID,
    cityId: VALID_CITY_ID,
    venueType: "mall",
    selectedMallId: VALID_MALL_ID,
    newMall: null,
    selectedOutletId: "55555555-6666-4777-8888-999999999999",
    storeName: "Sumber Roxy",
    floor: "Lantai Dasar",
    unitNo: "86",
    streetAddress: "",
    streetLat: "",
    streetLng: "",
    selectedBrandSlugs: ["samsung"],
    salesTotal: "120",
    salesInstallment: "50",
    noInstallments: false,
    selectedProviderSlugs: ["kredivo"],
    notes: "Good storefront",
    audioLink: "",
    photos: [{ mediaId: VALID_PHOTO_ID, slot: "signage" }],
    pendingPhotos: [{ localId: VALID_PENDING_ID, slot: "counter" }],
    audio: { mediaId: VALID_AUDIO_ID, durationSec: 12 },
    pendingAudio: null,
    ...overrides,
  };
}

describe("visit-draft v2 storage", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("saves and restores a valid v2 draft round-trip including photo slots and pending media", () => {
    const draft = sampleDraft();
    saveVisitDraft(draft);

    const restored = loadVisitDraft(Date.parse("2026-12-12T02:00:00.000Z"));
    expect(restored).toEqual(draft);

    clearVisitDraft();
    expect(loadVisitDraft(Date.parse("2026-12-12T02:00:00.000Z"))).toBeNull();
  });

  it("returns null for drafts older than 7 days", () => {
    saveVisitDraft(sampleDraft({ savedAt: "2026-12-01T00:00:00.000Z" }));
    const restored = loadVisitDraft(Date.parse("2026-12-12T00:00:00.000Z"));
    expect(restored).toBeNull();
  });

  it("returns null for malformed JSON or legacy version 1 drafts", () => {
    window.localStorage.setItem(VISIT_DRAFT_STORAGE_NAME, "{broken json");
    expect(loadVisitDraft()).toBeNull();

    window.localStorage.setItem(
      VISIT_DRAFT_STORAGE_NAME,
      JSON.stringify({ ...sampleDraft(), version: 1 }),
    );
    expect(loadVisitDraft(Date.parse("2026-12-12T02:00:00.000Z"))).toBeNull();
  });

  it("filters out invalid photo, pendingPhoto, and audio IDs", () => {
    const raw = {
      ...sampleDraft(),
      photos: [
        { mediaId: "not-a-uuid", slot: "signage" },
        { mediaId: VALID_PHOTO_ID, slot: "signage" },
      ],
      pendingPhotos: [
        { localId: "bad-local", slot: "counter" },
        { localId: VALID_PENDING_ID, slot: "counter" },
      ],
      audio: { mediaId: "bad-audio-id", durationSec: 5 },
    };
    window.localStorage.setItem(VISIT_DRAFT_STORAGE_NAME, JSON.stringify(raw));

    const restored = loadVisitDraft(Date.parse("2026-12-12T02:00:00.000Z"));
    expect(restored?.photos).toEqual([{ mediaId: VALID_PHOTO_ID, slot: "signage" }]);
    expect(restored?.pendingPhotos).toEqual([{ localId: VALID_PENDING_ID, slot: "counter" }]);
    expect(restored?.audio).toBeNull();
  });

  it("persists offline pendingSubmit queue metadata and purges drafts belonging to another user", () => {
    const ownerId = "77777777-8888-4999-8aaa-bbbbbbbbbbbb";
    const otherUserId = "88888888-9999-4aaa-8bbb-cccccccccccc";
    const queuedDraft = sampleDraft({
      userId: ownerId,
      noInstallments: true,
      salesInstallment: "0",
      selectedProviderSlugs: [],
      pendingSubmit: true,
      queuedAt: "2026-12-12T01:30:00.000Z",
    });
    saveVisitDraft(queuedDraft);

    const sameUser = loadVisitDraft(Date.parse("2026-12-12T02:00:00.000Z"), ownerId);
    expect(sameUser?.pendingSubmit).toBe(true);
    expect(sameUser?.noInstallments).toBe(true);
    expect(sameUser?.queuedAt).toBe("2026-12-12T01:30:00.000Z");

    const differentUser = loadVisitDraft(Date.parse("2026-12-12T02:00:00.000Z"), otherUserId);
    expect(differentUser).toBeNull();
    expect(window.localStorage.getItem(VISIT_DRAFT_STORAGE_NAME)).toBeNull();
  });
});
