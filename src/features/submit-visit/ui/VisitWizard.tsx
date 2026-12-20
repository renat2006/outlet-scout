"use client";

import { useTranslations } from "next-intl";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type {
  AgentCityOption,
  BrandOption,
  CountryCatalog,
  MallOption,
  ProviderOption,
} from "@/entities/geo";
import type { OutletListItem } from "@/entities/outlet";
import type { GpsStatus } from "@/entities/visit";
import { formatDistanceCompact } from "@/shared/lib";
import { Button, ButtonLink, Check, ChevronLeft, CloudOff } from "@/shared/ui";
import { compressPhotoForUpload } from "../lib/compress-photo";
import {
  clearAllDraftMediaBlobs,
  type DraftPhotoSlot,
  deleteDraftMediaBlob,
  loadDraftMediaBlob,
  saveDraftMediaBlob,
} from "../lib/draft-media-idb";
import { useGpsWarmup } from "../lib/use-gps-warmup";
import { useOnlineStatus } from "../lib/use-online-status";
import {
  clearVisitDraft,
  type DraftNewMall,
  loadVisitDraft,
  saveVisitDraft,
  type VisitDraft,
} from "../lib/visit-draft";
import {
  type AudioUploadItem,
  MediaStep,
  type PhotoUploadItem,
  validateAudioLinkUrl,
} from "./MediaStep";
import { OutletStep } from "./OutletStep";
import { parseSalesInteger, SalesStep } from "./SalesStep";

interface VisitWizardProps {
  locale: string;
  userId: string;
  cities: AgentCityOption[];
  initialCityId: string;
  initialMalls: MallOption[];
  initialMallId?: string;
  initialFloor?: string;
  initialOutlets: OutletListItem[];
  initialCatalog: CountryCatalog;
}

interface SavedResult {
  storeName: string;
  mallName: string | null;
  gpsStatus: GpsStatus;
  distanceM: number | null;
}

const MONOBRAND_HINTS: ReadonlyArray<{ pattern: RegExp; slug: string }> = [
  { pattern: /\b(ibox|digimap|erafone\s+apple)\b/i, slug: "apple" },
  { pattern: /\bsamsung\b/i, slug: "samsung" },
  { pattern: /\b(xiaomi|mi\s+store)\b/i, slug: "xiaomi" },
  { pattern: /\boppo\b/i, slug: "oppo" },
  { pattern: /\bvivo\b/i, slug: "vivo" },
  { pattern: /\brealme\b/i, slug: "realme" },
  { pattern: /\binfinix\b/i, slug: "infinix" },
  { pattern: /\bhuawei\b/i, slug: "huawei" },
  { pattern: /\bhonor\b/i, slug: "honor" },
];

function inferBrandFromStoreName(name: string, availableBrands: BrandOption[]): string | null {
  for (const rule of MONOBRAND_HINTS) {
    if (rule.pattern.test(name) && availableBrands.some((b) => b.slug === rule.slug)) {
      return rule.slug;
    }
  }
  return null;
}

function deletePendingServerMediaBestEffort(mediaId?: string) {
  if (!mediaId) return;
  void fetch(`/api/media/${encodeURIComponent(mediaId)}`, {
    method: "DELETE",
  }).catch(() => undefined);
}

export function VisitWizard({
  locale,
  userId,
  cities,
  initialCityId,
  initialMalls,
  initialMallId,
  initialFloor,
  initialOutlets,
  initialCatalog,
}: VisitWizardProps) {
  const t = useTranslations("visit");
  const gpsState = useGpsWarmup();
  const gpsFix = gpsState.fix;
  const online = useOnlineStatus();

  const [submissionId, setSubmissionId] = useState<string>(() => crypto.randomUUID());
  const [draftRestored, setDraftRestored] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [pendingSubmit, setPendingSubmit] = useState(false);
  const [queuedAt, setQueuedAt] = useState<string | null>(null);
  const [submitModeRefState, setSubmitModeRefState] = useState<"finish" | "next_in_mall">("finish");

  const [cityId, setCityId] = useState(initialCityId);
  const [cityLoading, setCityLoading] = useState(false);
  const [malls, setMalls] = useState<MallOption[]>(initialMalls);
  const [outlets, setOutlets] = useState<OutletListItem[]>(initialOutlets);
  const [catalog, setCatalog] = useState<CountryCatalog>(initialCatalog);

  const [venueType, setVenueType] = useState<"mall" | "street">("mall");
  const [selectedMallId, setSelectedMallId] = useState<string>(() =>
    initialMallId && initialMalls.some((m) => m.id === initialMallId) ? initialMallId : "",
  );
  const [newMall, setNewMall] = useState<DraftNewMall | null>(null);
  const [selectedOutletId, setSelectedOutletId] = useState("");
  const [storeName, setStoreName] = useState("");
  const [floor, setFloor] = useState(initialFloor ?? "");
  const [unitNo, setUnitNo] = useState("");
  const [streetAddress, setStreetAddress] = useState("");
  const [streetLat, setStreetLat] = useState("");
  const [streetLng, setStreetLng] = useState("");
  const [streetOsmId, setStreetOsmId] = useState<string | undefined>(undefined);

  const [selectedBrandSlugs, setSelectedBrandSlugs] = useState<string[]>([]);
  const [salesTotal, setSalesTotal] = useState("");
  const [salesInstallment, setSalesInstallment] = useState("");
  const [noInstallments, setNoInstallments] = useState(false);
  const [selectedProviderSlugs, setSelectedProviderSlugs] = useState<string[]>([]);

  const [photos, setPhotos] = useState<PhotoUploadItem[]>([]);
  const [audio, setAudio] = useState<AudioUploadItem | null>(null);
  const [audioLink, setAudioLink] = useState("");
  const [notes, setNotes] = useState("");
  const [capturing, setCapturing] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [saved, setSaved] = useState<SavedResult | null>(null);
  const [conveyorToast, setConveyorToast] = useState<string | null>(null);

  const objectUrlsRef = useRef<Set<string>>(new Set());
  const hydratedRef = useRef(false);
  const pendingDraftRef = useRef<VisitDraft | null>(null);
  const submitRef = useRef<(mode?: "finish" | "next_in_mall") => Promise<void>>(
    async () => undefined,
  );
  const retryFailedMediaRef = useRef<() => void>(() => undefined);

  const selectedCity = useMemo(
    () => cities.find((item) => item.id === cityId) ?? null,
    [cities, cityId],
  );

  useEffect(() => {
    const urls = objectUrlsRef.current;
    return () => {
      for (const url of urls) {
        URL.revokeObjectURL(url);
      }
      urls.clear();
    };
  }, []);

  useEffect(() => {
    const flushPendingDraft = () => {
      if (pendingDraftRef.current) {
        saveVisitDraft(pendingDraftRef.current);
      }
    };
    window.addEventListener("pagehide", flushPendingDraft);
    window.addEventListener("beforeunload", flushPendingDraft);
    return () => {
      window.removeEventListener("pagehide", flushPendingDraft);
      window.removeEventListener("beforeunload", flushPendingDraft);
    };
  }, []);

  const uploadPhotoFile = useCallback(async (localId: string, slot: DraftPhotoSlot, file: File) => {
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      setPhotos((prev) =>
        prev.map((item) =>
          item.localId === localId ? { ...item, status: "failed", errorReason: "network" } : item,
        ),
      );
      return;
    }

    try {
      const body = new FormData();
      body.append("kind", "photo");
      body.append("slot", slot);
      body.append("file", file);

      const res = await fetch("/api/media", { method: "POST", body });
      const data = (await res.json().catch(() => null)) as { id?: string } | null;
      if (!res.ok || !data?.id) {
        setPhotos((prev) =>
          prev.map((item) =>
            item.localId === localId
              ? { ...item, status: "failed", errorReason: "rejected" }
              : item,
          ),
        );
        return;
      }

      void deleteDraftMediaBlob(localId);
      setPhotos((prev) =>
        prev.map((item) =>
          item.localId === localId
            ? { ...item, status: "done", errorReason: undefined, mediaId: data.id }
            : item,
        ),
      );
    } catch {
      setPhotos((prev) =>
        prev.map((item) =>
          item.localId === localId ? { ...item, status: "failed", errorReason: "network" } : item,
        ),
      );
    }
  }, []);

  const uploadAudioFile = useCallback(
    async (localId: string, file: File, durationSec: number | null) => {
      if (typeof navigator !== "undefined" && !navigator.onLine) {
        setAudio((prev) =>
          prev?.localId === localId ? { ...prev, status: "failed", errorReason: "network" } : prev,
        );
        return;
      }

      try {
        const body = new FormData();
        body.append("kind", "audio");
        body.append("file", file);
        if (durationSec !== null) body.append("durationSec", String(durationSec));
        body.append("consent", "true");

        const res = await fetch("/api/media", { method: "POST", body });
        const data = (await res.json().catch(() => null)) as { id?: string } | null;
        if (!res.ok || !data?.id) {
          setAudio((prev) =>
            prev?.localId === localId
              ? { ...prev, status: "failed", errorReason: "rejected" }
              : prev,
          );
          return;
        }
        void deleteDraftMediaBlob(localId);
        setAudio((prev) =>
          prev?.localId === localId
            ? { ...prev, status: "done", errorReason: undefined, mediaId: data.id }
            : prev,
        );
      } catch {
        setAudio((prev) =>
          prev?.localId === localId ? { ...prev, status: "failed", errorReason: "network" } : prev,
        );
      }
    },
    [],
  );

  useEffect(() => {
    let active = true;

    const hydrate = async () => {
      const draft = loadVisitDraft(Date.now(), userId);
      if (!draft || !cities.some((item) => item.id === draft.cityId)) {
        hydratedRef.current = true;
        return;
      }

      const restoredPhotos: PhotoUploadItem[] = draft.photos.map((photo) => ({
        localId: crypto.randomUUID(),
        slot: photo.slot,
        previewUrl: `/api/media/${photo.mediaId}`,
        status: "done",
        mediaId: photo.mediaId,
      }));

      for (const pending of draft.pendingPhotos) {
        const stored = await loadDraftMediaBlob(pending.localId);
        if (!active || !stored) continue;
        const restoredFile = new File([stored.blob], stored.fileName, { type: stored.mimeType });
        const previewUrl = URL.createObjectURL(restoredFile);
        objectUrlsRef.current.add(previewUrl);
        const shouldAutoUpload = typeof navigator === "undefined" || navigator.onLine;
        restoredPhotos.push({
          localId: stored.localId,
          slot: stored.photoSlot ?? pending.slot,
          file: restoredFile,
          previewUrl,
          status: shouldAutoUpload ? "uploading" : "failed",
          errorReason: shouldAutoUpload ? undefined : "network",
        });
      }

      let restoredAudio: AudioUploadItem | null = draft.audio
        ? {
            status: "done",
            mediaId: draft.audio.mediaId,
            durationSec: draft.audio.durationSec,
          }
        : null;

      if (!restoredAudio && draft.pendingAudio) {
        const storedAudio = await loadDraftMediaBlob(draft.pendingAudio.localId);
        if (active && storedAudio) {
          const restoredFile = new File([storedAudio.blob], storedAudio.fileName, {
            type: storedAudio.mimeType,
          });
          const shouldAutoUpload = typeof navigator === "undefined" || navigator.onLine;
          restoredAudio = {
            localId: storedAudio.localId,
            file: restoredFile,
            status: shouldAutoUpload ? "uploading" : "failed",
            errorReason: shouldAutoUpload ? undefined : "network",
            durationSec: storedAudio.durationSec ?? draft.pendingAudio.durationSec,
          };
        }
      }

      if (!active) return;

      setSubmissionId(draft.submissionId);
      setVenueType(draft.venueType);
      setSelectedMallId(draft.selectedMallId);
      setNewMall(draft.newMall);
      setSelectedOutletId(draft.selectedOutletId);
      setStoreName(draft.storeName);
      setFloor(draft.floor);
      setUnitNo(draft.unitNo);
      setStreetAddress(draft.streetAddress);
      setStreetLat(draft.streetLat);
      setStreetLng(draft.streetLng);
      setStreetOsmId(draft.streetOsmId);
      setSelectedBrandSlugs(draft.selectedBrandSlugs);
      setSalesTotal(draft.salesTotal);
      setSalesInstallment(draft.salesInstallment);
      setNoInstallments(draft.noInstallments);
      setSelectedProviderSlugs(draft.selectedProviderSlugs);
      setNotes(draft.notes);
      setAudioLink(draft.audioLink);
      setPendingSubmit(Boolean(draft.pendingSubmit));
      setQueuedAt(draft.queuedAt ?? null);
      setPhotos(restoredPhotos);
      setAudio(restoredAudio);
      setDraftRestored(true);

      if (typeof navigator === "undefined" || navigator.onLine) {
        for (const item of restoredPhotos) {
          if (item.status === "uploading" && item.file) {
            void uploadPhotoFile(item.localId, item.slot, item.file);
          }
        }
        if (
          restoredAudio &&
          restoredAudio.status === "uploading" &&
          restoredAudio.localId &&
          restoredAudio.file
        ) {
          void uploadAudioFile(
            restoredAudio.localId,
            restoredAudio.file,
            restoredAudio.durationSec ?? null,
          );
        }
      }

      if (draft.cityId !== initialCityId) {
        setCityId(draft.cityId);
        setCityLoading(true);
        try {
          const res = await fetch(`/api/outlets?city=${encodeURIComponent(draft.cityId)}`);
          if (res.ok && active) {
            const data = (await res.json()) as {
              malls: MallOption[];
              outlets: OutletListItem[];
              catalog: CountryCatalog;
            };
            setMalls(data.malls);
            setOutlets(data.outlets);
            setCatalog(data.catalog);
          }
        } finally {
          if (active) {
            setCityLoading(false);
            hydratedRef.current = true;
          }
        }
      } else {
        hydratedRef.current = true;
      }
    };

    void hydrate();

    return () => {
      active = false;
    };
  }, [cities, initialCityId, uploadAudioFile, uploadPhotoFile, userId]);

  const refreshCityLists = useCallback(async (targetCityId: string) => {
    const res = await fetch(`/api/outlets?city=${encodeURIComponent(targetCityId)}`);
    if (!res.ok) return;
    const data = (await res.json()) as {
      malls: MallOption[];
      outlets: OutletListItem[];
      catalog: CountryCatalog;
    };
    setMalls(data.malls);
    setOutlets(data.outlets);
    setCatalog(data.catalog);
  }, []);

  const handleCityChange = async (nextCityId: string) => {
    setCityId(nextCityId);
    setSelectedMallId("");
    setNewMall(null);
    setSelectedOutletId("");
    setSelectedProviderSlugs([]);
    setCityLoading(true);
    try {
      await refreshCityLists(nextCityId);
    } finally {
      setCityLoading(false);
    }
  };

  const applyStoreNameWithBrandHint = (nextName: string) => {
    setStoreName(nextName);
    if (selectedBrandSlugs.length === 0) {
      const inferred = inferBrandFromStoreName(nextName, catalog.brands);
      if (inferred) {
        setSelectedBrandSlugs([inferred]);
      }
    }
  };

  const handleSelectExistingOutlet = (outlet: OutletListItem | null) => {
    if (!outlet) {
      setSelectedOutletId("");
      return;
    }
    setSelectedOutletId(outlet.id);
    applyStoreNameWithBrandHint(outlet.storeName);
    if (outlet.floor) setFloor(outlet.floor);
    if (outlet.unitNo) setUnitNo(outlet.unitNo);
    if (outlet.mallId) {
      setSelectedMallId(outlet.mallId);
      setNewMall(null);
    }
    if (outlet.address) setStreetAddress(outlet.address);
    setStreetLat(String(outlet.lat));
    setStreetLng(String(outlet.lng));
  };

  const handleToggleBrand = (slug: string) => {
    setSelectedBrandSlugs((prev) =>
      prev.includes(slug) ? prev.filter((item) => item !== slug) : [...prev, slug],
    );
  };

  const handleBrandCreated = (brand: BrandOption) => {
    setCatalog((prev) => {
      if (prev.brands.some((b) => b.slug === brand.slug)) return prev;
      return { ...prev, brands: [...prev.brands, brand] };
    });
    setSelectedBrandSlugs((prev) => (prev.includes(brand.slug) ? prev : [...prev, brand.slug]));
  };

  const handleProviderCreated = (provider: ProviderOption) => {
    setCatalog((prev) => {
      if (prev.providers.some((p) => p.slug === provider.slug)) return prev;
      return { ...prev, providers: [...prev.providers, provider] };
    });
    setNoInstallments(false);
    setSelectedProviderSlugs((prev) =>
      prev.includes(provider.slug) ? prev : [...prev, provider.slug],
    );
  };

  const handleNoInstallmentsChange = (next: boolean) => {
    setNoInstallments(next);
    if (next) {
      setSalesInstallment("0");
      setSelectedProviderSlugs([]);
    }
  };

  const handleSalesInstallmentChange = (value: string) => {
    setSalesInstallment(value);
    const parsed = parseSalesInteger(value);
    if (parsed !== null && parsed > 0 && noInstallments) {
      setNoInstallments(false);
    }
  };

  const handleToggleProvider = (slug: string) => {
    setSelectedProviderSlugs((prev) => {
      const next = prev.includes(slug) ? prev.filter((item) => item !== slug) : [...prev, slug];
      if (next.length > 0 && noInstallments) {
        setNoInstallments(false);
      }
      return next;
    });
  };

  const handleSetSlotPhoto = (slot: DraftPhotoSlot, fileList: FileList) => {
    const files =
      slot === "extra" ? Array.from(fileList).slice(0, 3) : [fileList[0]].filter(Boolean);

    if (slot !== "extra") {
      // Remove any prior photo occupying this mandatory slot.
      const prior = photos.find((p) => p.slot === slot);
      if (prior) {
        void deleteDraftMediaBlob(prior.localId);
        if (prior.mediaId) deletePendingServerMediaBestEffort(prior.mediaId);
        if (prior.previewUrl.startsWith("blob:")) {
          URL.revokeObjectURL(prior.previewUrl);
          objectUrlsRef.current.delete(prior.previewUrl);
        }
      }
    }

    for (const rawFile of files) {
      if (!rawFile) continue;
      const localId = crypto.randomUUID();
      const previewUrl = URL.createObjectURL(rawFile);
      objectUrlsRef.current.add(previewUrl);

      setPhotos((prev) => {
        const base = slot === "extra" ? prev : prev.filter((item) => item.slot !== slot);
        return [
          ...base,
          {
            localId,
            slot,
            file: rawFile,
            previewUrl,
            status: "uploading",
          },
        ];
      });

      void (async () => {
        const prepared = await compressPhotoForUpload(rawFile);
        await saveDraftMediaBlob({
          localId,
          kind: "photo",
          photoSlot: slot,
          blob: prepared,
          fileName: prepared.name,
          mimeType: prepared.type || "image/jpeg",
          createdAt: Date.now(),
        });
        const isOnlineNow = typeof navigator === "undefined" || navigator.onLine;
        setPhotos((prev) =>
          prev.map((item) =>
            item.localId === localId
              ? {
                  ...item,
                  file: prepared,
                  status: isOnlineNow ? "uploading" : "failed",
                  errorReason: isOnlineNow ? undefined : "network",
                }
              : item,
          ),
        );
        if (isOnlineNow) {
          await uploadPhotoFile(localId, slot, prepared);
        }
      })();
    }
  };

  const handleRetryPhoto = useCallback(
    (localId: string) => {
      const target = photos.find((item) => item.localId === localId);
      if (!target?.file) return;
      setPhotos((prev) =>
        prev.map((item) =>
          item.localId === localId
            ? { ...item, status: "uploading", errorReason: undefined }
            : item,
        ),
      );
      void uploadPhotoFile(localId, target.slot, target.file);
    },
    [photos, uploadPhotoFile],
  );

  const handleRemovePhoto = (localId: string) => {
    void deleteDraftMediaBlob(localId);
    const target = photos.find((item) => item.localId === localId);
    if (target?.mediaId) {
      deletePendingServerMediaBestEffort(target.mediaId);
    }
    setPhotos((prev) => {
      const found = prev.find((item) => item.localId === localId);
      if (found?.previewUrl.startsWith("blob:")) {
        URL.revokeObjectURL(found.previewUrl);
        objectUrlsRef.current.delete(found.previewUrl);
      }
      return prev.filter((item) => item.localId !== localId);
    });
  };

  const handleAudioBlobReady = async (blob: Blob, durationSec: number | null) => {
    if (audio?.localId) {
      void deleteDraftMediaBlob(audio.localId);
    }
    if (audio?.mediaId) {
      deletePendingServerMediaBestEffort(audio.mediaId);
    }

    const localId = crypto.randomUUID();
    const file =
      blob instanceof File
        ? blob
        : new File([blob], "recording.webm", { type: blob.type || "audio/webm" });

    setAudio({
      localId,
      file,
      status: "uploading",
      durationSec: durationSec ?? undefined,
    });

    await saveDraftMediaBlob({
      localId,
      kind: "audio",
      blob: file,
      fileName: file.name,
      mimeType: file.type || "audio/webm",
      durationSec: durationSec ?? undefined,
      consentLogged: true,
      createdAt: Date.now(),
    });

    const isOnlineNow = typeof navigator === "undefined" || navigator.onLine;
    if (!isOnlineNow) {
      setAudio((prev) =>
        prev?.localId === localId ? { ...prev, status: "failed", errorReason: "network" } : prev,
      );
      return;
    }
    await uploadAudioFile(localId, file, durationSec);
  };

  const handleRetryAudio = useCallback(() => {
    if (!audio?.file || !audio.localId) return;
    const localId = audio.localId;
    const file = audio.file;
    const durationSec = audio.durationSec ?? null;
    setAudio((prev) => (prev ? { ...prev, status: "uploading", errorReason: undefined } : null));
    void uploadAudioFile(localId, file, durationSec);
  }, [audio, uploadAudioFile]);

  const handleRemoveAudio = () => {
    if (audio?.localId) {
      void deleteDraftMediaBlob(audio.localId);
    }
    if (audio?.mediaId) {
      deletePendingServerMediaBestEffort(audio.mediaId);
    }
    setAudio(null);
  };

  const activeDbMall = useMemo(
    () => malls.find((item) => item.id === selectedMallId) ?? null,
    [malls, selectedMallId],
  );
  const activeMallName = activeDbMall?.name ?? newMall?.name ?? null;

  const resolvedCoords = useMemo(() => {
    if (venueType === "mall") {
      if (activeDbMall) return { lat: activeDbMall.lat, lng: activeDbMall.lng };
      if (newMall) {
        const lat = Number(newMall.lat);
        const lng = Number(newMall.lng);
        if (Number.isFinite(lat) && Number.isFinite(lng)) return { lat, lng };
      }
      return null;
    }
    const lat = streetLat.trim() === "" ? Number.NaN : Number(streetLat);
    const lng = streetLng.trim() === "" ? Number.NaN : Number(streetLng);
    if (Number.isFinite(lat) && Number.isFinite(lng)) return { lat, lng };
    return null;
  }, [venueType, activeDbMall, newMall, streetLat, streetLng]);

  const locationValid = useMemo(() => {
    if (selectedOutletId && outlets.some((o) => o.id === selectedOutletId)) {
      return true;
    }
    if (!storeName.trim()) return false;
    if (venueType === "mall") {
      return (
        Boolean(activeDbMall || newMall) &&
        floor.trim().length > 0 &&
        unitNo.trim().length > 0 &&
        resolvedCoords !== null
      );
    }
    return resolvedCoords !== null;
  }, [
    selectedOutletId,
    outlets,
    storeName,
    venueType,
    activeDbMall,
    newMall,
    floor,
    unitNo,
    resolvedCoords,
  ]);

  const parsedTotal = parseSalesInteger(salesTotal);
  const parsedInstallment = parseSalesInteger(salesInstallment);
  const brandsValid = selectedBrandSlugs.length > 0;
  const salesNumbersValid =
    parsedTotal !== null && parsedInstallment !== null && parsedInstallment <= parsedTotal;
  const providersValid = noInstallments
    ? parsedInstallment === 0
    : selectedProviderSlugs.length > 0;

  const signagePhoto = photos.find((item) => item.slot === "signage") ?? null;
  const counterPhoto = photos.find((item) => item.slot === "counter") ?? null;
  const hasRequiredPhotos = Boolean(signagePhoto && counterPhoto);

  const anyPhotoUploading = photos.some((item) => item.status === "uploading");
  const anyPhotoRejected = photos.some(
    (item) => item.status === "failed" && item.errorReason === "rejected",
  );
  const anyPhotoPendingUpload = photos.some((item) => item.status !== "done" || !item.mediaId);

  const trimmedAudioLink = audioLink.trim();
  const audioLinkUrlValid = validateAudioLinkUrl(trimmedAudioLink);
  const audioLinkError =
    trimmedAudioLink !== "" && !audioLinkUrlValid ? t("step3.audioLinkInvalid") : undefined;

  const hasRequiredAudio = audio !== null || (trimmedAudioLink !== "" && audioLinkUrlValid);
  const audioUploading = audio?.status === "uploading";
  const audioRejected = audio?.status === "failed" && audio.errorReason === "rejected";
  const audioPendingUpload = audio !== null && (audio.status !== "done" || !audio.mediaId);

  const canQueueOfflineSubmit =
    !capturing &&
    locationValid &&
    brandsValid &&
    salesNumbersValid &&
    providersValid &&
    hasRequiredPhotos &&
    hasRequiredAudio &&
    !anyPhotoUploading &&
    !audioUploading &&
    !anyPhotoRejected &&
    !audioRejected &&
    audioLinkUrlValid;

  const readyForServer = canQueueOfflineSubmit && !anyPhotoPendingUpload && !audioPendingUpload;

  const uploadedPhotoIds = useMemo(
    () =>
      photos
        .filter((item) => item.status === "done" && item.mediaId)
        .map((item) => item.mediaId as string),
    [photos],
  );

  const clearStoreFieldsKeepMall = (nextMallId?: string | null) => {
    pendingDraftRef.current = null;
    clearVisitDraft();
    void clearAllDraftMediaBlobs();
    for (const url of objectUrlsRef.current) {
      URL.revokeObjectURL(url);
    }
    objectUrlsRef.current.clear();
    gpsState.retry();

    setSubmissionId(crypto.randomUUID());
    setDraftRestored(false);
    setConfirmDiscard(false);
    setPendingSubmit(false);
    setQueuedAt(null);
    if (nextMallId) {
      setSelectedMallId(nextMallId);
      setNewMall(null);
    }
    setSelectedOutletId("");
    setStoreName("");
    setUnitNo("");
    // Floor stays sticky inside the Mall so floor-by-floor scouting takes 0 re-entry!
    setSelectedBrandSlugs([]);
    setSalesTotal("");
    setSalesInstallment("");
    setNoInstallments(false);
    setSelectedProviderSlugs([]);
    setPhotos([]);
    setAudio(null);
    setAudioLink("");
    setNotes("");
    setSubmitError(null);
  };

  const resetAll = (options?: { deleteUnattachedServerMedia?: boolean }) => {
    if (options?.deleteUnattachedServerMedia) {
      for (const id of uploadedPhotoIds) {
        deletePendingServerMediaBestEffort(id);
      }
      if (audio?.status === "done" && audio.mediaId) {
        deletePendingServerMediaBestEffort(audio.mediaId);
      }
    }
    clearStoreFieldsKeepMall();
    setFloor("");
    setStreetAddress("");
    setStreetLat("");
    setStreetLng("");
    setStreetOsmId(undefined);
    setSaved(null);
    setConveyorToast(null);
  };

  const handleSubmit = async (mode: "finish" | "next_in_mall" = "finish") => {
    if (!canQueueOfflineSubmit || submitting) return;
    if (parsedTotal === null || parsedInstallment === null) return;

    setSubmitModeRefState(mode);
    const isOnlineNow = typeof navigator === "undefined" || navigator.onLine;
    if (!isOnlineNow || !readyForServer) {
      const firstQueuedAt = queuedAt ?? new Date().toISOString();
      setQueuedAt(firstQueuedAt);
      setPendingSubmit(true);
      setSubmitError(null);
      if (isOnlineNow && !readyForServer) {
        retryFailedMediaRef.current();
      }
      return;
    }

    setSubmitting(true);
    setPendingSubmit(false);
    setSubmitError(null);

    const existingOutlet = selectedOutletId
      ? outlets.find((o) => o.id === selectedOutletId)
      : undefined;

    const payload = {
      clientSubmissionId: submissionId,
      clientCreatedAt: queuedAt ?? new Date().toISOString(),
      outlet: existingOutlet
        ? { existingOutletId: existingOutlet.id }
        : {
            new: {
              cityId,
              ...(venueType === "mall" && activeDbMall ? { mallId: activeDbMall.id } : {}),
              ...(venueType === "mall" && !activeDbMall && newMall && resolvedCoords
                ? {
                    newMall: {
                      name: newMall.name.trim(),
                      address: newMall.address.trim() || undefined,
                      lat: resolvedCoords.lat,
                      lng: resolvedCoords.lng,
                      osmId: newMall.osmId,
                    },
                  }
                : {}),
              storeName: storeName.trim(),
              mallName: venueType === "mall" ? (activeMallName ?? undefined) : undefined,
              address:
                venueType === "mall"
                  ? (activeDbMall?.address ?? newMall?.address.trim() ?? undefined)
                  : streetAddress.trim() || undefined,
              floor: venueType === "mall" ? floor.trim() || undefined : undefined,
              unitNo: venueType === "mall" ? unitNo.trim() || undefined : undefined,
              lat: resolvedCoords?.lat ?? 0,
              lng: resolvedCoords?.lng ?? 0,
              osmId: venueType === "street" ? streetOsmId : undefined,
              locationSource: venueType === "mall" ? "agent_mall" : "agent_search",
            },
          },
      brandSlugs: selectedBrandSlugs,
      isMultibrand: selectedBrandSlugs.length >= 2,
      salesTotal: parsedTotal,
      salesInstallment: noInstallments ? 0 : parsedInstallment,
      installmentStatus: noInstallments ? ("no" as const) : ("yes" as const),
      providerSlugs: noInstallments ? [] : selectedProviderSlugs,
      notes: notes.trim() || undefined,
      photoMediaIds: uploadedPhotoIds,
      audioMediaId: audio?.status === "done" ? audio.mediaId : undefined,
      audioLink: trimmedAudioLink || undefined,
      audioConsent: true,
      ...(gpsFix
        ? {
            agentLat: gpsFix.lat,
            agentLng: gpsFix.lng,
            agentAccuracyM: gpsFix.accuracyM,
            gpsCapturedAt: gpsFix.capturedAt,
          }
        : {}),
    };

    try {
      const res = await fetch("/api/visits", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json().catch(() => null)) as
        | {
            id: string;
            mallId?: string | null;
            gpsStatus?: GpsStatus;
            distanceM?: number | null;
          }
        | { error?: string }
        | null;

      if (!res.ok || !data || !("id" in data)) {
        setSubmitError(t("errors.submitFailed"));
        return;
      }

      const savedStore = existingOutlet?.storeName ?? storeName.trim();
      const savedMall = venueType === "mall" ? activeMallName : null;

      if (typeof navigator === "undefined" || navigator.onLine) {
        void refreshCityLists(cityId).catch(() => undefined);
      }

      if (mode === "next_in_mall" && venueType === "mall") {
        clearStoreFieldsKeepMall(data.mallId ?? activeDbMall?.id ?? null);
        setConveyorToast(
          t("conveyor.savedToast", {
            store: savedStore,
            mall: savedMall ?? "",
          }),
        );
        if (typeof window !== "undefined") {
          window.scrollTo({ top: 0, behavior: "smooth" });
        }
        return;
      }

      pendingDraftRef.current = null;
      clearVisitDraft();
      void clearAllDraftMediaBlobs();
      setSaved({
        storeName: savedStore,
        mallName: savedMall,
        gpsStatus: data.gpsStatus ?? "none",
        distanceM: data.distanceM ?? null,
      });
    } catch {
      if (typeof navigator !== "undefined" && !navigator.onLine) {
        setQueuedAt((prev) => prev ?? new Date().toISOString());
        setPendingSubmit(true);
      } else {
        setPendingSubmit(false);
      }
      setSubmitError(t("errors.networkFailed"));
    } finally {
      setSubmitting(false);
    }
  };

  submitRef.current = handleSubmit;
  retryFailedMediaRef.current = () => {
    for (const item of photos) {
      if (item.status === "failed" && item.errorReason !== "rejected" && item.file) {
        handleRetryPhoto(item.localId);
      }
    }
    if (audio?.status === "failed" && audio.errorReason !== "rejected" && audio.file) {
      handleRetryAudio();
    }
  };

  useEffect(() => {
    if (!online) return;
    retryFailedMediaRef.current();
  }, [online]);

  useEffect(() => {
    if (!online || !pendingSubmit || !readyForServer || submitting) return;
    setPendingSubmit(false);
    void submitRef.current(submitModeRefState);
  }, [online, pendingSubmit, readyForServer, submitting, submitModeRefState]);

  const hasDraftContent =
    pendingSubmit ||
    selectedOutletId !== "" ||
    storeName.trim() !== "" ||
    unitNo.trim() !== "" ||
    selectedBrandSlugs.length > 0 ||
    salesTotal !== "" ||
    salesInstallment !== "" ||
    noInstallments ||
    selectedProviderSlugs.length > 0 ||
    photos.length > 0 ||
    audio !== null ||
    audioLink.trim() !== "" ||
    notes.trim() !== "";

  useEffect(() => {
    if (!hydratedRef.current || saved || !hasDraftContent) {
      pendingDraftRef.current = null;
      return;
    }

    const draft: VisitDraft = {
      version: 2,
      savedAt: new Date().toISOString(),
      userId,
      submissionId,
      cityId,
      venueType,
      selectedMallId,
      newMall,
      selectedOutletId,
      storeName,
      floor,
      unitNo,
      streetAddress,
      streetLat,
      streetLng,
      ...(streetOsmId ? { streetOsmId } : {}),
      selectedBrandSlugs,
      salesTotal,
      salesInstallment,
      noInstallments,
      selectedProviderSlugs,
      notes,
      audioLink,
      pendingSubmit,
      queuedAt,
      photos: photos
        .filter((p) => p.status === "done" && p.mediaId)
        .map((p) => ({ mediaId: p.mediaId as string, slot: p.slot })),
      pendingPhotos: photos
        .filter((p) => p.status !== "done" && !p.mediaId)
        .map((p) => ({ localId: p.localId, slot: p.slot })),
      audio:
        audio?.status === "done" && audio.mediaId
          ? { mediaId: audio.mediaId, durationSec: audio.durationSec }
          : null,
      pendingAudio:
        audio && audio.status !== "done" && audio.localId
          ? { localId: audio.localId, durationSec: audio.durationSec }
          : null,
    };

    pendingDraftRef.current = draft;
    const timer = window.setTimeout(() => {
      saveVisitDraft(draft);
    }, 350);

    return () => window.clearTimeout(timer);
  }, [
    saved,
    hasDraftContent,
    userId,
    submissionId,
    cityId,
    venueType,
    selectedMallId,
    newMall,
    selectedOutletId,
    storeName,
    floor,
    unitNo,
    streetAddress,
    streetLat,
    streetLng,
    streetOsmId,
    selectedBrandSlugs,
    salesTotal,
    salesInstallment,
    noInstallments,
    selectedProviderSlugs,
    notes,
    audioLink,
    pendingSubmit,
    queuedAt,
    photos,
    audio,
  ]);

  const checklistBlocker = useMemo(() => {
    if (!locationValid) {
      if (venueType === "mall" && !activeDbMall && !newMall) return t("blockers.selectMall");
      if (venueType === "mall" && (!floor.trim() || !unitNo.trim()))
        return t("blockers.enterFloorUnit");
      if (!storeName.trim()) return t("blockers.enterStoreName");
      return t("blockers.selectStreetLocation");
    }
    if (!brandsValid) return t("blockers.selectBrand");
    if (!salesNumbersValid) {
      if (parsedTotal !== null && parsedInstallment !== null && parsedInstallment > parsedTotal) {
        return t("step2.installmentExceedsTotal");
      }
      return t("blockers.enterSales");
    }
    if (!providersValid) return t("blockers.selectProviders");
    if (!signagePhoto) return t("blockers.addSignagePhoto");
    if (!counterPhoto) return t("blockers.addCounterPhoto");
    if (!hasRequiredAudio) return t("blockers.addAudio");
    if (anyPhotoUploading || audioUploading) return t("step3.uploading");
    if (anyPhotoRejected || audioRejected) return t("step3.uploadFailed");
    if (!audioLinkUrlValid) return t("step3.audioLinkInvalid");
    return null;
  }, [
    locationValid,
    venueType,
    activeDbMall,
    newMall,
    floor,
    unitNo,
    storeName,
    brandsValid,
    salesNumbersValid,
    parsedTotal,
    parsedInstallment,
    providersValid,
    signagePhoto,
    counterPhoto,
    hasRequiredAudio,
    anyPhotoUploading,
    audioUploading,
    anyPhotoRejected,
    audioRejected,
    audioLinkUrlValid,
    t,
  ]);

  const gpsSummaryText = (result: SavedResult) => {
    if (result.gpsStatus === "near") return t("gps.near");
    if (result.gpsStatus === "far") {
      return result.distanceM !== null
        ? t("gps.remoteDistance", { distance: formatDistanceCompact(result.distanceM, locale) })
        : t("gps.far");
    }
    if (result.gpsStatus === "weak") return t("gps.weak");
    return t("gps.none");
  };

  if (saved) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-[460px] flex-col items-center justify-center gap-6 px-5 py-12 text-center">
        <div className="flex size-14 items-center justify-center rounded-full bg-accent-soft text-accent">
          <Check className="size-7" aria-hidden="true" />
        </div>
        <div className="flex flex-col gap-1.5">
          <h1 className="text-[24px] leading-8 font-semibold tracking-[-0.02em] text-ink">
            {t("success.title")}
          </h1>
          <p className="text-sm font-medium text-ink">
            {[saved.storeName, saved.mallName].filter(Boolean).join(" · ")}
          </p>
          <p className="text-[14px] leading-5 text-ink-secondary">{gpsSummaryText(saved)}</p>
        </div>
        <div className="flex w-full flex-col gap-3 pt-2">
          {saved.mallName ? (
            <Button
              variant="primary"
              size="mobile"
              fullWidth
              onClick={() => {
                setSaved(null);
                clearStoreFieldsKeepMall();
              }}
            >
              {t("conveyor.nextInMall", { mall: saved.mallName })}
            </Button>
          ) : null}
          <Button
            variant={saved.mallName ? "secondary" : "primary"}
            size="mobile"
            fullWidth
            onClick={() => resetAll()}
          >
            {t("success.newVisit")}
          </Button>
          <ButtonLink href={`/${locale}/app`} variant="secondary" size="mobile" fullWidth>
            {t("success.home")}
          </ButtonLink>
        </div>
      </main>
    );
  }

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[460px] flex-col px-4 pt-4 sm:px-5">
      <header className="flex items-center justify-between gap-2 pb-3">
        <ButtonLink
          href={`/${locale}/app`}
          variant="ghost"
          size="desktop"
          icon={<ChevronLeft className="size-4 shrink-0" aria-hidden="true" />}
          className="-ml-3 px-3 text-ink"
        >
          {t("homeLink")}
        </ButtonLink>
        <h1 className="text-[17px] leading-6 font-semibold tracking-[-0.01em] text-ink">
          {t("checklistTitle")}
        </h1>
      </header>

      <main className="flex flex-1 flex-col gap-4 pb-32">
        {conveyorToast ? (
          <div
            role="status"
            className="flex items-center justify-between gap-2 rounded-xl border border-accent/30 bg-accent-soft px-3.5 py-2.5 text-sm font-medium text-accent"
          >
            <span>{conveyorToast}</span>
            <button
              type="button"
              onClick={() => setConveyorToast(null)}
              className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-lg text-xs font-semibold text-accent hover:bg-accent/10"
            >
              OK
            </button>
          </div>
        ) : null}

        {draftRestored ? (
          <div
            role="status"
            className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-hairline bg-bg-grouped px-3.5 py-2"
          >
            {confirmDiscard ? (
              <>
                <span className="text-[13px] font-medium text-ink">
                  {t("draft.confirmDiscard")}
                </span>
                <div className="flex items-center gap-1.5">
                  <Button
                    type="button"
                    variant="destructive"
                    size="desktop"
                    onClick={() => resetAll({ deleteUnattachedServerMedia: true })}
                  >
                    {t("draft.confirmYes")}
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    size="desktop"
                    onClick={() => setConfirmDiscard(false)}
                  >
                    {t("draft.confirmCancel")}
                  </Button>
                </div>
              </>
            ) : (
              <>
                <span className="text-[13px] font-medium text-ink-secondary">
                  {t("draft.restored")}
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  size="desktop"
                  onClick={() => setConfirmDiscard(true)}
                >
                  {t("draft.discard")}
                </Button>
              </>
            )}
          </div>
        ) : null}

        <OutletStep
          locale={locale}
          cities={cities}
          selectedCityId={cityId}
          onCityChange={(next) => void handleCityChange(next)}
          cityLoading={cityLoading}
          malls={malls}
          outlets={outlets}
          venueType={venueType}
          onVenueTypeChange={setVenueType}
          selectedMallId={selectedMallId}
          onSelectMallId={setSelectedMallId}
          newMall={newMall}
          onSelectNewMall={setNewMall}
          selectedOutletId={selectedOutletId}
          onSelectExistingOutlet={handleSelectExistingOutlet}
          storeName={storeName}
          onStoreNameChange={applyStoreNameWithBrandHint}
          floor={floor}
          onFloorChange={setFloor}
          unitNo={unitNo}
          onUnitNoChange={setUnitNo}
          streetAddress={streetAddress}
          streetLat={streetLat}
          streetLng={streetLng}
          onPickStreetPlace={(place) => {
            if (place.name) applyStoreNameWithBrandHint(place.name);
            setStreetAddress(place.address);
            setStreetLat(String(place.lat));
            setStreetLng(String(place.lng));
            setStreetOsmId(place.osmId);
          }}
          gpsState={gpsState}
        />

        <SalesStep
          countryId={selectedCity?.countryId ?? ""}
          brands={catalog.brands}
          providers={catalog.providers}
          selectedBrandSlugs={selectedBrandSlugs}
          onToggleBrand={handleToggleBrand}
          onBrandCreated={handleBrandCreated}
          salesTotal={salesTotal}
          onSalesTotalChange={setSalesTotal}
          salesInstallment={salesInstallment}
          onSalesInstallmentChange={handleSalesInstallmentChange}
          noInstallments={noInstallments}
          onNoInstallmentsChange={handleNoInstallmentsChange}
          selectedProviderSlugs={selectedProviderSlugs}
          onToggleProvider={handleToggleProvider}
          onProviderCreated={handleProviderCreated}
        />

        <MediaStep
          photos={photos}
          onSetSlotPhoto={handleSetSlotPhoto}
          onRetryPhoto={handleRetryPhoto}
          onRemovePhoto={handleRemovePhoto}
          audio={audio}
          onAudioBlobReady={(blob, dur) => void handleAudioBlobReady(blob, dur)}
          onRetryAudio={handleRetryAudio}
          onRemoveAudio={handleRemoveAudio}
          audioLink={audioLink}
          onAudioLinkChange={setAudioLink}
          audioLinkError={audioLinkError}
          notes={notes}
          onNotesChange={setNotes}
          onCaptureChange={setCapturing}
        />

        {submitError ? (
          <div role="alert" className="rounded-xl border border-danger/30 bg-bg p-4">
            <p className="text-sm text-danger">{submitError}</p>
          </div>
        ) : null}
      </main>

      <footer className="sticky bottom-0 -mx-4 border-t border-hairline bg-bg/95 px-4 py-3 backdrop-blur sm:-mx-5 sm:px-5">
        {!online ? (
          <div
            role="status"
            className="mb-2 flex items-center gap-2 rounded-lg border border-hairline bg-bg-grouped px-3 py-2 text-[13px] text-ink-secondary"
          >
            <CloudOff className="size-4 shrink-0" aria-hidden="true" />
            <span>{t("network.offline")}</span>
          </div>
        ) : null}

        {pendingSubmit ? (
          <p
            role="status"
            className="mb-2 rounded-lg border border-hairline bg-accent-soft px-3 py-2 text-[13px] font-medium text-accent"
          >
            {t("network.pendingSubmit")}
          </p>
        ) : checklistBlocker ? (
          <p className="mb-2 text-center text-xs leading-4 text-ink-secondary">
            {checklistBlocker}
          </p>
        ) : null}

        {venueType === "mall" && activeMallName ? (
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button
              type="button"
              variant="primary"
              size="mobile"
              fullWidth
              disabled={!canQueueOfflineSubmit}
              loading={submitting && submitModeRefState === "next_in_mall"}
              onClick={() => void handleSubmit("next_in_mall")}
            >
              {t("conveyor.saveAndNextInMall", { mall: activeMallName })}
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="mobile"
              disabled={!canQueueOfflineSubmit}
              loading={submitting && submitModeRefState === "finish"}
              onClick={() => void handleSubmit("finish")}
            >
              {t("submit")}
            </Button>
          </div>
        ) : (
          <Button
            type="button"
            variant="primary"
            size="mobile"
            fullWidth
            disabled={!canQueueOfflineSubmit}
            loading={submitting}
            onClick={() => void handleSubmit("finish")}
          >
            {t("submit")}
          </Button>
        )}
      </footer>
    </div>
  );
}
