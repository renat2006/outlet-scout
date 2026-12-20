"use client";

import { useTranslations } from "next-intl";
import { useEffect, useId, useRef, useState } from "react";
import {
  Button,
  buttonClasses,
  Camera,
  Check,
  Mic,
  Plus,
  RefreshCw,
  Square,
  TextField,
  Trash2,
  Upload,
} from "@/shared/ui";
import type { DraftPhotoSlot } from "../lib/draft-media-idb";

export interface PhotoUploadItem {
  localId: string;
  slot: DraftPhotoSlot;
  file?: File;
  previewUrl: string;
  status: "uploading" | "done" | "failed";
  errorReason?: "network" | "rejected";
  mediaId?: string;
}

export interface AudioUploadItem {
  localId?: string;
  file?: File;
  status: "uploading" | "done" | "failed";
  errorReason?: "network" | "rejected";
  mediaId?: string;
  durationSec?: number;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function validateAudioLinkUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return true;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:") return false;
    return parsed.hostname.includes(".") || parsed.hostname === "localhost";
  } catch {
    return false;
  }
}

interface MediaStepProps {
  photos: PhotoUploadItem[];
  onSetSlotPhoto: (slot: DraftPhotoSlot, files: FileList) => void;
  onRetryPhoto: (localId: string) => void;
  onRemovePhoto: (localId: string) => void;
  audio: AudioUploadItem | null;
  onAudioBlobReady: (blob: Blob, durationSec: number | null) => void;
  onRetryAudio: () => void;
  onRemoveAudio: () => void;
  audioLink: string;
  onAudioLinkChange: (value: string) => void;
  audioLinkError?: string;
  notes: string;
  onNotesChange: (value: string) => void;
  onCaptureChange: (busy: boolean) => void;
}

const PREFERRED_AUDIO_MIMES = ["audio/mp4", "audio/webm;codecs=opus", "audio/webm"] as const;

function pickRecorderMimeType(): string | undefined {
  if (typeof MediaRecorder === "undefined" || typeof MediaRecorder.isTypeSupported !== "function") {
    return undefined;
  }
  return PREFERRED_AUDIO_MIMES.find((mime) => MediaRecorder.isTypeSupported(mime));
}

function formatTimer(seconds: number): string {
  const mins = String(Math.floor(seconds / 60)).padStart(2, "0");
  const secs = String(seconds % 60).padStart(2, "0");
  return `${mins}:${secs}`;
}

export function MediaStep({
  photos,
  onSetSlotPhoto,
  onRetryPhoto,
  onRemovePhoto,
  audio,
  onAudioBlobReady,
  onRetryAudio,
  onRemoveAudio,
  audioLink,
  onAudioLinkChange,
  audioLinkError,
  notes,
  onNotesChange,
  onCaptureChange,
}: MediaStepProps) {
  const t = useTranslations("visit");
  const notesId = useId();
  const [recorderSupported, setRecorderSupported] = useState(false);
  const [requesting, setRequesting] = useState(false);
  const mounted = useRef(false);
  const [recording, setRecording] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [recordError, setRecordError] = useState<string | null>(null);
  const [showLinkInput, setShowLinkInput] = useState(audioLink.trim() !== "");

  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const startedAtRef = useRef<number>(0);

  useEffect(() => {
    if (audioLink.trim() !== "") {
      setShowLinkInput(true);
    }
  }, [audioLink]);

  useEffect(() => {
    setRecorderSupported(
      typeof window !== "undefined" &&
        typeof MediaRecorder !== "undefined" &&
        Boolean(navigator.mediaDevices?.getUserMedia),
    );
  }, []);

  useEffect(() => {
    if (!recording) return;
    const interval = window.setInterval(() => {
      setElapsedSec(Math.floor((Date.now() - startedAtRef.current) / 1000));
    }, 500);
    return () => window.clearInterval(interval);
  }, [recording]);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      if (recorderRef.current) recorderRef.current.onstop = null;
      recorderRef.current?.stop();
      for (const track of streamRef.current?.getTracks() ?? []) {
        track.stop();
      }
    };
  }, []);

  const startRecording = async () => {
    if (!navigator.mediaDevices?.getUserMedia) return;
    setRecordError(null);
    setRequesting(true);
    onCaptureChange(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!mounted.current) {
        for (const track of stream.getTracks()) track.stop();
        return;
      }
      streamRef.current = stream;
      const mimeType = pickRecorderMimeType();
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);
      chunksRef.current = [];
      startedAtRef.current = Date.now();
      setElapsedSec(0);

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunksRef.current.push(event.data);
      };

      recorder.onstop = () => {
        const finalDuration = Math.max(1, Math.round((Date.now() - startedAtRef.current) / 1000));
        const blobType = recorder.mimeType || mimeType || "audio/webm";
        const blob = new Blob(chunksRef.current, { type: blobType });
        for (const track of stream.getTracks()) {
          track.stop();
        }
        streamRef.current = null;
        recorderRef.current = null;
        setRecording(false);
        onCaptureChange(false);
        if (blob.size > 0) {
          onAudioBlobReady(blob, finalDuration);
        }
      };

      recorderRef.current = recorder;
      recorder.start();
      setRecording(true);
    } catch {
      for (const track of streamRef.current?.getTracks() ?? []) track.stop();
      streamRef.current = null;
      recorderRef.current = null;
      onCaptureChange(false);
      setRecordError(t("step3.micPermissionError"));
    } finally {
      setRequesting(false);
    }
  };

  const stopRecording = () => {
    recorderRef.current?.stop();
  };

  const signagePhoto = photos.find((item) => item.slot === "signage") ?? null;
  const counterPhoto = photos.find((item) => item.slot === "counter") ?? null;
  const extraPhotos = photos.filter((item) => item.slot === "extra");
  const canAddExtra = extraPhotos.length < 3;

  const audioSrc =
    audio?.status === "done" && audio.mediaId && UUID_RE.test(audio.mediaId)
      ? `/api/media/${audio.mediaId}`
      : null;

  const statusText = (item: PhotoUploadItem) => {
    if (item.status === "uploading") return t("step3.uploading");
    if (item.status === "done") return t("step3.uploaded");
    if (item.errorReason === "rejected") return t("step3.uploadFailed");
    return t("step3.savedLocally");
  };

  const renderMandatorySlot = (
    slot: "signage" | "counter",
    title: string,
    hint: string,
    current: PhotoUploadItem | null,
    testId: string,
  ) => (
    <div className="flex flex-col gap-2.5 rounded-xl border border-hairline bg-bg-grouped p-3.5">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[14px] leading-5 font-semibold text-ink">{title}</p>
          <p className="mt-0.5 text-xs leading-4 text-ink-secondary">{hint}</p>
        </div>
        {current?.status === "done" ? (
          <span className="inline-flex size-6 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent">
            <Check className="size-3.5" aria-hidden="true" />
          </span>
        ) : null}
      </div>

      {current ? (
        <div className="flex items-center gap-3">
          <div className="relative h-20 w-28 shrink-0 overflow-hidden rounded-lg border border-hairline bg-fill">
            {/* biome-ignore lint/performance/noImgElement: local object URL preview before submission */}
            <img src={current.previewUrl} alt={title} className="size-full object-cover" />
          </div>
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <span
              className={`text-xs font-medium ${
                current.errorReason === "rejected" ? "text-danger" : "text-ink-secondary"
              }`}
            >
              {statusText(current)}
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              {current.status === "failed" && current.file ? (
                <Button
                  type="button"
                  variant="secondary"
                  size="desktop"
                  icon={<RefreshCw className="size-4 shrink-0" aria-hidden="true" />}
                  onClick={() => onRetryPhoto(current.localId)}
                >
                  {t("step3.retryUpload")}
                </Button>
              ) : null}
              <Button
                type="button"
                variant="secondary"
                size="desktop"
                icon={<Trash2 className="size-4 shrink-0" aria-hidden="true" />}
                onClick={() => onRemovePhoto(current.localId)}
              >
                {t("step3.removePhoto")}
              </Button>
            </div>
          </div>
        </div>
      ) : (
        <label
          className={buttonClasses({
            variant: "secondary",
            size: "mobile",
            fullWidth: true,
          })}
        >
          <Camera className="size-5 shrink-0" aria-hidden="true" />
          <span>{t("media.shootOrPick")}</span>
          <input
            type="file"
            accept="image/*"
            data-testid={testId}
            className="sr-only"
            onChange={(event) => {
              if (event.target.files?.length) {
                onSetSlotPhoto(slot, event.target.files);
                event.target.value = "";
              }
            }}
          />
        </label>
      )}
    </div>
  );

  return (
    <>
      <section className="flex flex-col gap-3 rounded-[var(--radius-mobile-card)] border border-hairline bg-bg p-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[16px] leading-6 font-semibold text-ink">
            {t("media.photosHeading")}
          </h2>
          <span className="text-xs font-medium text-ink-secondary">
            {t("media.requiredSlotsCount", {
              done: (signagePhoto ? 1 : 0) + (counterPhoto ? 1 : 0),
            })}
          </span>
        </div>

        {renderMandatorySlot(
          "signage",
          t("media.slotSignageTitle"),
          t("media.slotSignageHint"),
          signagePhoto,
          "photo-slot-signage",
        )}

        {renderMandatorySlot(
          "counter",
          t("media.slotCounterTitle"),
          t("media.slotCounterHint"),
          counterPhoto,
          "photo-slot-counter",
        )}

        {extraPhotos.length > 0 ? (
          <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            {extraPhotos.map((item) => (
              <li
                key={item.localId}
                className="flex flex-col overflow-hidden rounded-xl border border-hairline bg-bg"
              >
                <div className="relative aspect-[4/3] w-full bg-fill">
                  {/* biome-ignore lint/performance/noImgElement: local object URL preview */}
                  <img
                    src={item.previewUrl}
                    alt={t("step3.photoPreviewAlt")}
                    className="size-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => onRemovePhoto(item.localId)}
                    aria-label={t("step3.removePhoto")}
                    className="absolute top-1.5 right-1.5 inline-flex size-11 cursor-pointer items-center justify-center rounded-full border border-hairline bg-bg/95 text-ink shadow-sm"
                  >
                    <Trash2 className="size-4" aria-hidden="true" />
                  </button>
                </div>
                <span className="px-2.5 py-1.5 text-xs text-ink-secondary">{statusText(item)}</span>
              </li>
            ))}
          </ul>
        ) : null}

        {canAddExtra ? (
          <label
            className={buttonClasses({
              variant: "ghost",
              size: "desktop",
              fullWidth: true,
            })}
          >
            <Plus className="size-4 shrink-0" aria-hidden="true" />
            <span>{t("media.addExtraPhoto")}</span>
            <input
              type="file"
              accept="image/*"
              multiple
              data-testid="photo-slot-extra"
              className="sr-only"
              onChange={(event) => {
                if (event.target.files?.length) {
                  onSetSlotPhoto("extra", event.target.files);
                  event.target.value = "";
                }
              }}
            />
          </label>
        ) : null}
      </section>

      <section className="flex flex-col gap-3 rounded-[var(--radius-mobile-card)] border border-hairline bg-bg p-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[16px] leading-6 font-semibold text-ink">
            {t("media.audioHeading")}
          </h2>
          {audio?.status === "done" || (audioLink.trim() !== "" && !audioLinkError) ? (
            <span className="inline-flex size-6 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent">
              <Check className="size-3.5" aria-hidden="true" />
            </span>
          ) : null}
        </div>
        <p className="text-xs leading-4 text-ink-secondary">{t("media.audioHint")}</p>

        {audio ? (
          <div className="flex flex-col gap-2 rounded-xl border border-hairline bg-bg-grouped p-3.5">
            <div className="flex items-center justify-between gap-2">
              <span
                className={`text-sm font-medium ${
                  audio.errorReason === "rejected" ? "text-danger" : "text-ink"
                }`}
              >
                {audio.status === "uploading"
                  ? t("step3.uploading")
                  : audio.status === "done"
                    ? t("step3.audioReady")
                    : audio.errorReason === "rejected"
                      ? t("step3.uploadFailed")
                      : t("step3.savedLocally")}
              </span>
              <div className="flex items-center gap-1">
                {audio.status === "failed" && audio.file ? (
                  <button
                    type="button"
                    onClick={onRetryAudio}
                    aria-label={t("step3.retryUpload")}
                    className="inline-flex size-11 cursor-pointer items-center justify-center rounded-lg text-accent hover:bg-fill focus-visible:outline-2 focus-visible:outline-accent"
                  >
                    <RefreshCw className="size-4" aria-hidden="true" />
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={onRemoveAudio}
                  aria-label={t("step3.removeAudio")}
                  className="inline-flex size-11 cursor-pointer items-center justify-center rounded-lg text-ink-secondary hover:bg-fill hover:text-danger focus-visible:outline-2 focus-visible:outline-accent"
                >
                  <Trash2 className="size-4" aria-hidden="true" />
                </button>
              </div>
            </div>
            {audioSrc ? (
              // biome-ignore lint/a11y/useMediaCaption: field voice note recorded by agent
              <audio controls src={audioSrc} className="w-full" />
            ) : null}
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {recorderSupported ? (
              recording ? (
                <Button
                  type="button"
                  variant="destructive"
                  size="mobile"
                  fullWidth
                  icon={<Square className="size-5 shrink-0" aria-hidden="true" />}
                  onClick={stopRecording}
                >
                  {t("step3.stopRecording", { time: formatTimer(elapsedSec) })}
                </Button>
              ) : (
                <Button
                  type="button"
                  variant="secondary"
                  size="mobile"
                  fullWidth
                  disabled={requesting}
                  icon={<Mic className="size-5 shrink-0" aria-hidden="true" />}
                  onClick={() => void startRecording()}
                >
                  {t("step3.startRecording")}
                </Button>
              )
            ) : null}

            {recordError ? (
              <p role="alert" className="text-[13px] text-danger">
                {recordError}
              </p>
            ) : null}

            <div className="grid grid-cols-2 gap-2">
              <label
                className={buttonClasses({
                  variant: "ghost",
                  size: "desktop",
                  fullWidth: true,
                })}
              >
                <Upload className="size-4 shrink-0" aria-hidden="true" />
                <span>{t("step3.uploadAudioFile")}</span>
                <input
                  type="file"
                  accept="audio/*"
                  data-testid="audio-file-input"
                  className="sr-only"
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (file) {
                      onAudioBlobReady(file, null);
                      event.target.value = "";
                    }
                  }}
                />
              </label>

              <Button
                type="button"
                variant="ghost"
                size="desktop"
                fullWidth
                onClick={() => setShowLinkInput((prev) => !prev)}
              >
                {t("step3.audioLinkLabel")}
              </Button>
            </div>
          </div>
        )}

        {showLinkInput && !audio ? (
          <TextField
            label={t("step3.audioLinkLabel")}
            value={audioLink}
            onChange={(event) => onAudioLinkChange(event.target.value)}
            placeholder="https://..."
            error={audioLinkError}
          />
        ) : null}

        <div className="flex flex-col gap-1.5 border-t border-hairline pt-3">
          <label htmlFor={notesId} className="text-[13px] leading-[18px] font-medium text-ink">
            {t("step3.notesLabel")}
          </label>
          <textarea
            id={notesId}
            rows={2}
            value={notes}
            onChange={(event) => onNotesChange(event.target.value)}
            placeholder={t("step3.notesPlaceholder")}
            maxLength={1000}
            className="min-h-[72px] w-full resize-y rounded-[var(--radius-mobile-input)] border border-hairline bg-bg px-3.5 py-2.5 text-base text-ink placeholder:text-ink-tertiary focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-accent"
          />
        </div>
      </section>
    </>
  );
}
