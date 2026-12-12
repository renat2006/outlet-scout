"use client";

import { useTranslations } from "next-intl";
import { useCallback, useEffect, useRef, useState } from "react";
import type { AgentCityOption, CountryCatalog } from "@/entities/geo";
import type { OutletListItem } from "@/entities/outlet";
import type { GpsStatus } from "@/entities/visit";
import { Button, ButtonLink, Check, ChevronLeft, CloudOff } from "@/shared/ui";
import { compressPhotoForUpload } from "../lib/compress-photo";
import { useGpsWarmup } from "../lib/use-gps-warmup";
import { useOnlineStatus } from "../lib/use-online-status";
import {
  clearVisitDraft,
  loadVisitDraft,
  saveVisitDraft,
  type VisitDraft,
} from "../lib/visit-draft";
import { type AudioUploadItem, MediaStep, type PhotoUploadItem } from "./MediaStep";
import { type NewOutletDraft, OutletStep } from "./OutletStep";
import { type SalesSource, SalesStep } from "./SalesStep";

interface VisitWizardProps {
  locale: string;
  cities: AgentCityOption[];
  initialCityId: string;
  initialOutlets: OutletListItem[];
  initialCatalog: CountryCatalog;
}

const EMPTY_NEW_OUTLET: NewOutletDraft = {
  storeName: "",
  mallName: "",
  floor: "",
  unitNo: "",
  lat: "",
  lng: "",
  gmapsUrl: "",
  locationSource: "agent_manual",
};

interface SavedResult {
  gpsStatus: GpsStatus;
  distanceM: number | null;
}

export function VisitWizard({
  locale,
  cities,
  initialCityId,
  initialOutlets,
  initialCatalog,
}: VisitWizardProps) {
  const t = useTranslations("visit");
  const gpsFix = useGpsWarmup();
  const online = useOnlineStatus();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [submissionId, setSubmissionId] = useState<string>(() => crypto.randomUUID());
  const [draftRestored, setDraftRestored] = useState(false);
  const [pendingSubmit, setPendingSubmit] = useState(false);

  const [cityId, setCityId] = useState(initialCityId);
  const [cityLoading, setCityLoading] = useState(false);
  const [outlets, setOutlets] = useState<OutletListItem[]>(initialOutlets);
  const [catalog, setCatalog] = useState<CountryCatalog>(initialCatalog);

  const [outletMode, setOutletMode] = useState<"existing" | "new">(
    initialOutlets.length > 0 ? "existing" : "new",
  );
  const [selectedOutletId, setSelectedOutletId] = useState("");
  const [newOutlet, setNewOutlet] = useState<NewOutletDraft>(EMPTY_NEW_OUTLET);

  const [selectedBrandSlugs, setSelectedBrandSlugs] = useState<string[]>([]);
  const [customBrandsText, setCustomBrandsText] = useState("");
  const [isMultibrand, setIsMultibrand] = useState(false);
  const [multibrandTouched, setMultibrandTouched] = useState(false);
  const [salesTotal, setSalesTotal] = useState("");
  const [salesInstallment, setSalesInstallment] = useState("");
  const [salesSource, setSalesSource] = useState<SalesSource>("estimate");
  const [selectedProviderSlugs, setSelectedProviderSlugs] = useState<string[]>([]);
  const [customProvidersText, setCustomProvidersText] = useState("");

  const [photos, setPhotos] = useState<PhotoUploadItem[]>([]);
  const [audio, setAudio] = useState<AudioUploadItem | null>(null);
  const [audioLink, setAudioLink] = useState("");
  const [notes, setNotes] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [saved, setSaved] = useState<SavedResult | null>(null);

  const objectUrlsRef = useRef<Set<string>>(new Set());
  const hydratedRef = useRef(false);
  const pendingDraftRef = useRef<VisitDraft | null>(null);
  const submitRef = useRef<() => Promise<void>>(async () => undefined);
  const retryFailedPhotosRef = useRef<() => void>(() => undefined);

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

  useEffect(() => {
    const draft = loadVisitDraft();
    if (!draft || !cities.some((item) => item.id === draft.cityId)) {
      hydratedRef.current = true;
      return;
    }

    setStep(draft.step);
    setSubmissionId(draft.submissionId);
    setOutletMode(draft.outletMode);
    setNewOutlet(draft.newOutlet);
    setSelectedBrandSlugs(draft.selectedBrandSlugs);
    setCustomBrandsText(draft.customBrandsText);
    setIsMultibrand(draft.isMultibrand);
    setMultibrandTouched(draft.multibrandTouched);
    setSalesTotal(draft.salesTotal);
    setSalesInstallment(draft.salesInstallment);
    setSalesSource(draft.salesSource);
    setSelectedProviderSlugs(draft.selectedProviderSlugs);
    setCustomProvidersText(draft.customProvidersText);
    setNotes(draft.notes);
    setAudioLink(draft.audioLink);
    setPhotos(
      draft.photos.map((photo) => ({
        localId: crypto.randomUUID(),
        previewUrl: `/api/media/${photo.mediaId}`,
        status: "done",
        mediaId: photo.mediaId,
      })),
    );
    setAudio(
      draft.audio
        ? {
            status: "done",
            mediaId: draft.audio.mediaId,
            durationSec: draft.audio.durationSec,
          }
        : null,
    );
    setDraftRestored(true);

    if (draft.cityId !== initialCityId) {
      setCityId(draft.cityId);
      setCityLoading(true);
      void fetch(`/api/outlets?city=${encodeURIComponent(draft.cityId)}`)
        .then(async (res) => {
          if (!res.ok) return;
          const data = (await res.json()) as {
            outlets: OutletListItem[];
            catalog: CountryCatalog;
          };
          setOutlets(data.outlets);
          setCatalog(data.catalog);
          setSelectedOutletId(draft.selectedOutletId);
        })
        .catch(() => undefined)
        .finally(() => {
          setCityLoading(false);
          hydratedRef.current = true;
        });
    } else {
      setSelectedOutletId(draft.selectedOutletId);
      hydratedRef.current = true;
    }
  }, [cities, initialCityId]);

  const handleCityChange = async (nextCityId: string) => {
    setCityId(nextCityId);
    setSelectedOutletId("");
    setSelectedProviderSlugs([]);
    setCityLoading(true);
    try {
      const res = await fetch(`/api/outlets?city=${encodeURIComponent(nextCityId)}`);
      if (res.ok) {
        const data = (await res.json()) as {
          outlets: OutletListItem[];
          catalog: CountryCatalog;
        };
        setOutlets(data.outlets);
        setCatalog(data.catalog);
        setOutletMode(data.outlets.length > 0 ? "existing" : "new");
      }
    } finally {
      setCityLoading(false);
    }
  };

  const handleToggleBrand = (slug: string) => {
    setSelectedBrandSlugs((prev) => {
      const next = prev.includes(slug) ? prev.filter((item) => item !== slug) : [...prev, slug];
      if (!multibrandTouched && next.length > 1) {
        setIsMultibrand(true);
      }
      return next;
    });
  };

  const handleToggleProvider = (slug: string) => {
    setSelectedProviderSlugs((prev) =>
      prev.includes(slug) ? prev.filter((item) => item !== slug) : [...prev, slug],
    );
  };

  const uploadPhotoFile = useCallback(async (localId: string, file: File) => {
    try {
      const prepared = await compressPhotoForUpload(file);
      const body = new FormData();
      body.append("kind", "photo");
      body.append("file", prepared);

      const res = await fetch("/api/media", { method: "POST", body });
      const data = (await res.json().catch(() => null)) as { id?: string } | null;
      if (!res.ok || !data?.id) {
        setPhotos((prev) =>
          prev.map((item) => (item.localId === localId ? { ...item, status: "failed" } : item)),
        );
        return;
      }

      setPhotos((prev) =>
        prev.map((item) =>
          item.localId === localId ? { ...item, status: "done", mediaId: data.id } : item,
        ),
      );
    } catch {
      setPhotos((prev) =>
        prev.map((item) => (item.localId === localId ? { ...item, status: "failed" } : item)),
      );
    }
  }, []);

  const handleAddPhotos = (fileList: FileList) => {
    const remainingSlots = Math.max(0, 10 - photos.length);
    const chosen = Array.from(fileList).slice(0, remainingSlots);
    const nextItems: Array<PhotoUploadItem & { file: File }> = chosen.map((file) => {
      const previewUrl = URL.createObjectURL(file);
      objectUrlsRef.current.add(previewUrl);
      return {
        localId: crypto.randomUUID(),
        file,
        previewUrl,
        status: "uploading",
      };
    });

    setPhotos((prev) => [...prev, ...nextItems]);
    for (const item of nextItems) {
      void uploadPhotoFile(item.localId, item.file);
    }
  };

  const handleRetryPhoto = useCallback(
    (localId: string) => {
      const target = photos.find((item) => item.localId === localId);
      if (!target?.file) return;
      setPhotos((prev) =>
        prev.map((item) => (item.localId === localId ? { ...item, status: "uploading" } : item)),
      );
      void uploadPhotoFile(localId, target.file);
    },
    [photos, uploadPhotoFile],
  );

  const handleRemovePhoto = (localId: string) => {
    setPhotos((prev) => {
      const found = prev.find((item) => item.localId === localId);
      if (found?.previewUrl.startsWith("blob:")) {
        URL.revokeObjectURL(found.previewUrl);
        objectUrlsRef.current.delete(found.previewUrl);
      }
      return prev.filter((item) => item.localId !== localId);
    });
  };

  const handleAudioBlobReady = async (blob: Blob, durationSec: number | null, consent: boolean) => {
    setAudio({ status: "uploading", durationSec: durationSec ?? undefined });

    try {
      const file =
        blob instanceof File
          ? blob
          : new File([blob], "recording.webm", { type: blob.type || "audio/webm" });
      const body = new FormData();
      body.append("kind", "audio");
      body.append("file", file);
      if (durationSec !== null) body.append("durationSec", String(durationSec));
      if (consent) body.append("consent", "on");

      const res = await fetch("/api/media", { method: "POST", body });
      const data = (await res.json().catch(() => null)) as { id?: string } | null;
      if (!res.ok || !data?.id) {
        setAudio((prev) => (prev ? { ...prev, status: "failed" } : null));
        return;
      }
      setAudio((prev) => (prev ? { ...prev, status: "done", mediaId: data.id } : null));
    } catch {
      setAudio((prev) => (prev ? { ...prev, status: "failed" } : null));
    }
  };

  const handleRemoveAudio = () => {
    setAudio(null);
  };

  const parsedNewLat = newOutlet.lat.trim() === "" ? Number.NaN : Number(newOutlet.lat);
  const parsedNewLng = newOutlet.lng.trim() === "" ? Number.NaN : Number(newOutlet.lng);
  const step1Valid =
    outletMode === "existing"
      ? selectedOutletId !== ""
      : newOutlet.storeName.trim().length > 0 &&
        Number.isFinite(parsedNewLat) &&
        Number.isFinite(parsedNewLng) &&
        parsedNewLat >= -90 &&
        parsedNewLat <= 90 &&
        parsedNewLng >= -180 &&
        parsedNewLng <= 180;

  const totalNum = salesTotal.trim() === "" ? Number.NaN : Number(salesTotal);
  const installmentNum = salesInstallment.trim() === "" ? Number.NaN : Number(salesInstallment);
  const step2Valid =
    (selectedBrandSlugs.length > 0 || customBrandsText.trim().length > 0) &&
    Number.isInteger(totalNum) &&
    totalNum >= 0 &&
    Number.isInteger(installmentNum) &&
    installmentNum >= 0 &&
    installmentNum <= totalNum;

  const uploadedPhotoIds = photos
    .filter((item) => item.status === "done" && item.mediaId)
    .map((item) => item.mediaId as string);
  const anyPhotoUploading = photos.some((item) => item.status === "uploading");
  const audioUploading = audio?.status === "uploading";
  const step3Valid =
    uploadedPhotoIds.length >= 1 &&
    uploadedPhotoIds.length <= 10 &&
    !anyPhotoUploading &&
    !audioUploading;

  const handleSubmit = async () => {
    if (!step1Valid || !step2Valid || !step3Valid || submitting) return;

    if (typeof navigator !== "undefined" && !navigator.onLine) {
      setPendingSubmit(true);
      setSubmitError(null);
      return;
    }

    setSubmitting(true);
    setPendingSubmit(false);
    setSubmitError(null);

    const payload = {
      clientSubmissionId: submissionId,
      clientCreatedAt: new Date().toISOString(),
      outlet:
        outletMode === "existing"
          ? { existingOutletId: selectedOutletId }
          : {
              new: {
                cityId,
                storeName: newOutlet.storeName.trim(),
                mallName: newOutlet.mallName.trim() || undefined,
                floor: newOutlet.floor.trim() || undefined,
                unitNo: newOutlet.unitNo.trim() || undefined,
                lat: parsedNewLat,
                lng: parsedNewLng,
                gmapsUrl: newOutlet.gmapsUrl.trim() || undefined,
                locationSource: newOutlet.locationSource,
              },
            },
      brandSlugs: selectedBrandSlugs,
      customBrandsText: customBrandsText.trim() || undefined,
      isMultibrand,
      salesTotal: totalNum,
      salesInstallment: installmentNum,
      salesSource,
      providerSlugs: selectedProviderSlugs,
      customProvidersText: customProvidersText.trim() || undefined,
      notes: notes.trim() || undefined,
      photoMediaIds: uploadedPhotoIds,
      audioMediaId: audio?.status === "done" ? audio.mediaId : undefined,
      audioLink: audioLink.trim() || undefined,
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
        | { id: string; duplicate?: boolean; gpsStatus?: GpsStatus; distanceM?: number | null }
        | { error?: string }
        | null;

      if (!res.ok || !data || !("id" in data)) {
        setSubmitError(t("errors.submitFailed"));
        return;
      }

      pendingDraftRef.current = null;
      clearVisitDraft();
      setDraftRestored(false);
      setPendingSubmit(false);
      setSaved({
        gpsStatus: data.gpsStatus ?? "none",
        distanceM: data.distanceM ?? null,
      });
    } catch {
      setPendingSubmit(true);
      setSubmitError(t("errors.networkFailed"));
    } finally {
      setSubmitting(false);
    }
  };

  submitRef.current = handleSubmit;
  retryFailedPhotosRef.current = () => {
    for (const item of photos) {
      if (item.status === "failed" && item.file) {
        handleRetryPhoto(item.localId);
      }
    }
  };

  useEffect(() => {
    if (!online) return;
    retryFailedPhotosRef.current();
    if (pendingSubmit) {
      setPendingSubmit(false);
      void submitRef.current();
    }
  }, [online, pendingSubmit]);

  const hasDraftContent =
    step > 1 ||
    selectedOutletId !== "" ||
    newOutlet.storeName.trim() !== "" ||
    selectedBrandSlugs.length > 0 ||
    customBrandsText.trim() !== "" ||
    salesTotal !== "" ||
    salesInstallment !== "" ||
    selectedProviderSlugs.length > 0 ||
    customProvidersText.trim() !== "" ||
    uploadedPhotoIds.length > 0 ||
    audio?.status === "done" ||
    audioLink.trim() !== "" ||
    notes.trim() !== "";

  useEffect(() => {
    if (!hydratedRef.current || saved || !hasDraftContent) {
      pendingDraftRef.current = null;
      return;
    }

    const draft: VisitDraft = {
      version: 1,
      savedAt: new Date().toISOString(),
      step,
      submissionId,
      cityId,
      outletMode,
      selectedOutletId,
      newOutlet,
      selectedBrandSlugs,
      customBrandsText,
      isMultibrand,
      multibrandTouched,
      salesTotal,
      salesInstallment,
      salesSource,
      selectedProviderSlugs,
      customProvidersText,
      notes,
      audioLink,
      photos: uploadedPhotoIds.map((mediaId) => ({ mediaId })),
      audio:
        audio?.status === "done" && audio.mediaId
          ? { mediaId: audio.mediaId, durationSec: audio.durationSec }
          : null,
    };

    pendingDraftRef.current = draft;
    const timer = window.setTimeout(() => {
      saveVisitDraft(draft);
    }, 400);

    return () => window.clearTimeout(timer);
  }, [
    saved,
    hasDraftContent,
    step,
    submissionId,
    cityId,
    outletMode,
    selectedOutletId,
    newOutlet,
    selectedBrandSlugs,
    customBrandsText,
    isMultibrand,
    multibrandTouched,
    salesTotal,
    salesInstallment,
    salesSource,
    selectedProviderSlugs,
    customProvidersText,
    notes,
    audioLink,
    uploadedPhotoIds,
    audio,
  ]);

  const resetWizard = () => {
    pendingDraftRef.current = null;
    clearVisitDraft();
    for (const url of objectUrlsRef.current) {
      URL.revokeObjectURL(url);
    }
    objectUrlsRef.current.clear();
    setStep(1);
    setSubmissionId(crypto.randomUUID());
    setDraftRestored(false);
    setPendingSubmit(false);
    setSelectedOutletId("");
    setNewOutlet(EMPTY_NEW_OUTLET);
    setSelectedBrandSlugs([]);
    setCustomBrandsText("");
    setIsMultibrand(false);
    setMultibrandTouched(false);
    setSalesTotal("");
    setSalesInstallment("");
    setSalesSource("estimate");
    setSelectedProviderSlugs([]);
    setCustomProvidersText("");
    setPhotos([]);
    setAudio(null);
    setAudioLink("");
    setNotes("");
    setSubmitError(null);
    setSaved(null);
  };

  const gpsSummaryText = (result: SavedResult) => {
    if (result.gpsStatus === "near") return t("gps.near");
    if (result.gpsStatus === "far") {
      return result.distanceM !== null
        ? t("gps.farDistance", { meters: result.distanceM })
        : t("gps.far");
    }
    if (result.gpsStatus === "weak") return t("gps.weak");
    return t("gps.none");
  };

  if (saved) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-[440px] flex-col items-center justify-center gap-6 px-5 py-12 text-center">
        <div className="flex size-14 items-center justify-center rounded-full bg-accent-soft text-accent">
          <Check className="size-7" aria-hidden="true" />
        </div>
        <div className="flex flex-col gap-2">
          <h1 className="text-[24px] leading-8 font-semibold tracking-[-0.02em] text-ink">
            {t("success.title")}
          </h1>
          <p className="text-[15px] leading-5 text-ink-secondary">{gpsSummaryText(saved)}</p>
        </div>
        <div className="flex w-full flex-col gap-3 pt-2">
          <Button variant="primary" size="mobile" fullWidth onClick={resetWizard}>
            {t("success.newVisit")}
          </Button>
          <ButtonLink href={`/${locale}/app`} variant="secondary" size="mobile" fullWidth>
            {t("success.home")}
          </ButtonLink>
        </div>
      </main>
    );
  }

  const stepTitles = {
    1: t("step1.title"),
    2: t("step2.title"),
    3: t("step3.title"),
  } as const;

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[440px] flex-col px-5 pt-5">
      <header className="flex flex-col gap-3 pb-5">
        <div className="flex items-center justify-between gap-2">
          <ButtonLink
            href={`/${locale}/app`}
            variant="ghost"
            size="desktop"
            icon={<ChevronLeft className="size-4 shrink-0" aria-hidden="true" />}
            className="-ml-3 px-3 text-ink"
          >
            {t("homeLink")}
          </ButtonLink>
          <span className="text-[13px] font-medium text-ink-secondary">
            {t("stepIndicator", { current: step })}
          </span>
        </div>

        <div className="grid grid-cols-3 gap-1.5" aria-hidden="true">
          {[1, 2, 3].map((segment) => (
            <div
              key={segment}
              className={`h-1 rounded-full transition-colors ${
                segment <= step ? "bg-accent" : "bg-hairline"
              }`}
            />
          ))}
        </div>

        <h1 className="text-[24px] leading-8 font-semibold tracking-[-0.02em] text-ink">
          {stepTitles[step]}
        </h1>
      </header>

      <main className="flex-1 pb-28">
        {draftRestored ? (
          <div
            role="status"
            className="mb-4 flex items-center justify-between gap-2 rounded-[var(--radius-mobile-input)] border border-hairline bg-bg-grouped px-3.5 py-2"
          >
            <span className="text-[13px] font-medium text-ink-secondary">
              {t("draft.restored")}
            </span>
            <Button type="button" variant="ghost" size="desktop" onClick={resetWizard}>
              {t("draft.discard")}
            </Button>
          </div>
        ) : null}

        {step === 1 ? (
          <OutletStep
            locale={locale}
            cities={cities}
            selectedCityId={cityId}
            onCityChange={(next) => void handleCityChange(next)}
            cityLoading={cityLoading}
            outlets={outlets}
            mode={outletMode}
            onModeChange={setOutletMode}
            selectedOutletId={selectedOutletId}
            onSelectOutlet={setSelectedOutletId}
            newOutlet={newOutlet}
            onNewOutletChange={setNewOutlet}
            gpsFix={gpsFix}
          />
        ) : null}

        {step === 2 ? (
          <SalesStep
            brands={catalog.brands}
            providers={catalog.providers}
            selectedBrandSlugs={selectedBrandSlugs}
            onToggleBrand={handleToggleBrand}
            customBrandsText={customBrandsText}
            onCustomBrandsChange={setCustomBrandsText}
            isMultibrand={isMultibrand}
            onMultibrandChange={(checked) => {
              setMultibrandTouched(true);
              setIsMultibrand(checked);
            }}
            salesTotal={salesTotal}
            onSalesTotalChange={setSalesTotal}
            salesInstallment={salesInstallment}
            onSalesInstallmentChange={setSalesInstallment}
            salesSource={salesSource}
            onSalesSourceChange={setSalesSource}
            selectedProviderSlugs={selectedProviderSlugs}
            onToggleProvider={handleToggleProvider}
            customProvidersText={customProvidersText}
            onCustomProvidersChange={setCustomProvidersText}
          />
        ) : null}

        {step === 3 ? (
          <MediaStep
            photos={photos}
            onAddPhotos={handleAddPhotos}
            onRetryPhoto={handleRetryPhoto}
            onRemovePhoto={handleRemovePhoto}
            audio={audio}
            onAudioBlobReady={(blob, dur, consent) => void handleAudioBlobReady(blob, dur, consent)}
            onRemoveAudio={handleRemoveAudio}
            audioLink={audioLink}
            onAudioLinkChange={setAudioLink}
            notes={notes}
            onNotesChange={setNotes}
          />
        ) : null}

        {submitError ? (
          <div
            role="alert"
            className="mt-4 flex flex-col gap-2 rounded-[var(--radius-mobile-input)] border border-danger/30 bg-bg p-4"
          >
            <p className="text-sm text-danger">{submitError}</p>
            <Button
              type="button"
              variant="secondary"
              size="desktop"
              onClick={() => void handleSubmit()}
            >
              {t("errors.retry")}
            </Button>
          </div>
        ) : null}
      </main>

      <footer className="sticky bottom-0 -mx-5 border-t border-hairline bg-bg/95 px-5 py-3 backdrop-blur">
        {!online ? (
          <div
            role="status"
            className="mb-2.5 flex items-center gap-2 rounded-[var(--radius-desktop-control)] border border-hairline bg-bg-grouped px-3 py-2 text-[13px] text-ink-secondary"
          >
            <CloudOff className="size-4 shrink-0" aria-hidden="true" />
            <span>{t("network.offline")}</span>
          </div>
        ) : null}
        {pendingSubmit ? (
          <p
            role="status"
            className="mb-2.5 rounded-[var(--radius-desktop-control)] border border-hairline bg-accent-soft px-3 py-2 text-[13px] font-medium text-accent"
          >
            {t("network.pendingSubmit")}
          </p>
        ) : null}
        <div className="flex items-center gap-3">
          {step > 1 ? (
            <Button
              type="button"
              variant="secondary"
              size="mobile"
              onClick={() => setStep((prev) => (prev === 3 ? 2 : 1))}
            >
              {t("back")}
            </Button>
          ) : null}

          {step === 1 ? (
            <Button
              type="button"
              variant="primary"
              size="mobile"
              fullWidth
              disabled={!step1Valid}
              onClick={() => setStep(2)}
            >
              {t("next")}
            </Button>
          ) : null}

          {step === 2 ? (
            <Button
              type="button"
              variant="primary"
              size="mobile"
              fullWidth
              disabled={!step2Valid}
              onClick={() => setStep(3)}
            >
              {t("next")}
            </Button>
          ) : null}

          {step === 3 ? (
            <Button
              type="button"
              variant="primary"
              size="mobile"
              fullWidth
              disabled={!step1Valid || !step2Valid || !step3Valid}
              loading={submitting}
              onClick={() => void handleSubmit()}
            >
              {t("submit")}
            </Button>
          ) : null}
        </div>
      </footer>
    </div>
  );
}
