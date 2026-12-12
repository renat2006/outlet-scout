"use client";

import { useTranslations } from "next-intl";
import { useEffect, useId, useRef, useState } from "react";
import {
  Button,
  buttonClasses,
  Camera,
  Checkbox,
  Image as ImageIcon,
  Mic,
  RefreshCw,
  Square,
  TextField,
  Trash2,
  Upload,
} from "@/shared/ui";
import { NoteDictation } from "./NoteDictation";

export interface PhotoUploadItem {
  localId: string;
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
  onAddPhotos: (files: FileList) => void;
  onRetryPhoto: (localId: string) => void;
  onRemovePhoto: (localId: string) => void;
  audioConsent: boolean;
  onAudioConsentChange: (checked: boolean) => void;
  audio: AudioUploadItem | null;
  onAudioBlobReady: (blob: Blob, durationSec: number | null, consent: boolean) => void;
  onRetryAudio: () => void;
  onRemoveAudio: () => void;
  audioLink: string;
  onAudioLinkChange: (value: string) => void;
  audioLinkError?: string;
  notes: string;
  onNotesChange: (value: string) => void;
  onCaptureChange: (busy: boolean) => void;
  readinessSummary: string;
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
  onAddPhotos,
  onRetryPhoto,
  onRemovePhoto,
  audioConsent,
  onAudioConsentChange,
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
  readinessSummary,
}: MediaStepProps) {
  const t = useTranslations("visit");
  const [truncated, setTruncated] = useState(false);
  const [dictating, setDictating] = useState(false);
  const notesId = useId();
  const hasAudioActivity = audioConsent || audio !== null || audioLink.trim() !== "";
  const [audioExpanded, setAudioExpanded] = useState(hasAudioActivity);
  const [recorderSupported, setRecorderSupported] = useState(false);
  const [requesting, setRequesting] = useState(false);
  const mounted = useRef(false);
  const [recording, setRecording] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [recordError, setRecordError] = useState<string | null>(null);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const startedAtRef = useRef<number>(0);

  useEffect(() => {
    if (hasAudioActivity) {
      setAudioExpanded(true);
    }
  }, [hasAudioActivity]);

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
    if (!audioConsent || !navigator.mediaDevices?.getUserMedia) return;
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
          onAudioBlobReady(blob, finalDuration, true);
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

  const canAddMorePhotos = photos.length < 10;
  const audioSrc =
    audio?.status === "done" && audio.mediaId && UUID_RE.test(audio.mediaId)
      ? `/api/media/${audio.mediaId}`
      : null;

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col gap-3">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="text-[15px] leading-5 font-semibold text-ink">
            {t("step3.photosHeading")}
          </h2>
          <span className="text-[13px] text-ink-secondary">{photos.length} / 10</span>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <label
            className={buttonClasses({
              variant: "secondary",
              size: "mobile",
              fullWidth: true,
              className: !canAddMorePhotos ? "pointer-events-none opacity-50" : undefined,
            })}
          >
            <Camera className="size-5 shrink-0" aria-hidden="true" />
            <span>{t("step3.takePhoto")}</span>
            <input
              type="file"
              accept="image/*"
              capture="environment"
              multiple
              disabled={!canAddMorePhotos}
              data-testid="photo-camera-input"
              className="sr-only"
              onChange={(event) => {
                if (event.target.files?.length) {
                  onAddPhotos(event.target.files);
                  event.target.value = "";
                }
              }}
            />
          </label>

          <label
            className={buttonClasses({
              variant: "secondary",
              size: "mobile",
              fullWidth: true,
              className: !canAddMorePhotos ? "pointer-events-none opacity-50" : undefined,
            })}
          >
            <ImageIcon className="size-5 shrink-0" aria-hidden="true" />
            <span>{t("step3.fromGallery")}</span>
            <input
              type="file"
              accept="image/*"
              multiple
              disabled={!canAddMorePhotos}
              data-testid="photo-gallery-input"
              className="sr-only"
              onChange={(event) => {
                if (event.target.files?.length) {
                  onAddPhotos(event.target.files);
                  event.target.value = "";
                }
              }}
            />
          </label>
        </div>

        <p className="text-[13px] leading-[18px] text-ink-secondary">{t("step3.photoHint")}</p>

        {photos.length > 0 ? (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {photos.map((item) => (
              <li
                key={item.localId}
                className="flex flex-col overflow-hidden rounded-[var(--radius-desktop-card)] border border-hairline bg-bg"
              >
                <div className="relative aspect-[4/3] w-full bg-fill">
                  {/* biome-ignore lint/performance/noImgElement: local object URL preview before submission */}
                  <img
                    src={item.previewUrl}
                    alt={t("step3.photoPreviewAlt")}
                    className="size-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => onRemovePhoto(item.localId)}
                    aria-label={t("step3.removePhoto")}
                    className="absolute top-1.5 right-1.5 inline-flex size-11 cursor-pointer items-center justify-center rounded-full border border-hairline bg-bg/95 text-ink shadow-sm backdrop-blur transition-colors hover:bg-bg hover:text-danger focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                  >
                    <Trash2 className="size-4" aria-hidden="true" />
                  </button>
                </div>
                <div className="flex min-h-[44px] items-center justify-between gap-1.5 px-2.5 py-1.5">
                  <span
                    className={`text-xs leading-4 ${
                      item.errorReason === "rejected"
                        ? "font-medium text-danger"
                        : "text-ink-secondary"
                    }`}
                  >
                    {item.status === "uploading"
                      ? t("step3.uploading")
                      : item.status === "done"
                        ? t("step3.uploaded")
                        : item.errorReason === "rejected"
                          ? t("step3.uploadFailed")
                          : t("step3.savedLocally")}
                  </span>
                  {item.status === "failed" && item.file ? (
                    <button
                      type="button"
                      onClick={() => onRetryPhoto(item.localId)}
                      aria-label={t("step3.retryUpload")}
                      className="inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-lg text-accent hover:bg-fill focus-visible:outline-2 focus-visible:outline-accent"
                    >
                      <RefreshCw className="size-4" aria-hidden="true" />
                    </button>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        ) : null}
      </section>

      <section className="flex flex-col gap-3">
        {!audioExpanded ? (
          <Button
            type="button"
            variant="secondary"
            size="mobile"
            fullWidth
            icon={<Mic className="size-5 shrink-0" aria-hidden="true" />}
            onClick={() => setAudioExpanded(true)}
          >
            {t("step3.expandAudio")}
          </Button>
        ) : (
          <>
            <h2 className="text-[15px] leading-5 font-semibold text-ink">
              {t("step3.audioHeading")}
            </h2>

            <p className="rounded-[var(--radius-mobile-input)] border border-hairline bg-bg-grouped px-3.5 py-2.5 text-xs leading-[18px] text-ink-secondary">
              {t("step3.audioConsentScript")}
            </p>

            <Checkbox
              label={t("step3.audioConsent")}
              checked={audioConsent}
              disabled={recording || requesting}
              onChange={(event) => onAudioConsentChange(event.target.checked)}
            />

            {recorderSupported ? (
              <div className="flex flex-col gap-2.5 rounded-[var(--radius-mobile-card)] border border-hairline bg-bg p-4">
                {recording ? (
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
                    disabled={!audioConsent || dictating || requesting}
                    icon={<Mic className="size-5 shrink-0" aria-hidden="true" />}
                    onClick={() => void startRecording()}
                  >
                    {t("step3.startRecording")}
                  </Button>
                )}
                {recordError ? (
                  <p role="alert" className="text-[13px] text-danger">
                    {recordError}
                  </p>
                ) : null}
              </div>
            ) : null}

            {audio ? (
              <div className="flex flex-col gap-2 rounded-[var(--radius-mobile-card)] border border-hairline bg-bg p-4">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`text-sm ${
                      audio.errorReason === "rejected" ? "text-danger" : "text-ink-secondary"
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
                  <div className="flex items-center">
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
                  // biome-ignore lint/a11y/useMediaCaption: field voice note preview recorded by the agent
                  <audio controls src={audioSrc} className="w-full" />
                ) : null}
              </div>
            ) : (
              <label
                aria-disabled={!audioConsent}
                className={buttonClasses({
                  variant: "ghost",
                  size: "desktop",
                  fullWidth: true,
                  className: !audioConsent ? "pointer-events-none opacity-50" : undefined,
                })}
              >
                <Upload className="size-4 shrink-0" aria-hidden="true" />
                <span>{t("step3.uploadAudioFile")}</span>
                <input
                  type="file"
                  accept="audio/*"
                  disabled={!audioConsent}
                  className="sr-only"
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (file && audioConsent) {
                      onAudioBlobReady(file, null, true);
                      event.target.value = "";
                    }
                  }}
                />
              </label>
            )}

            <TextField
              label={t("step3.audioLinkLabel")}
              value={audioLink}
              disabled={!audioConsent && audioLink.trim() === ""}
              onChange={(event) => onAudioLinkChange(event.target.value)}
              placeholder="https://..."
              error={audioLinkError}
            />
          </>
        )}
      </section>

      <section className="flex flex-col gap-1.5">
        <label htmlFor={notesId} className="text-[13px] leading-[18px] font-medium text-ink">
          {t("step3.notesLabel")}
        </label>
        <textarea
          id={notesId}
          rows={3}
          readOnly={dictating}
          value={notes}
          onChange={(event) => {
            setTruncated(false);
            onNotesChange(event.target.value);
          }}
          placeholder={t("step3.notesPlaceholder")}
          maxLength={1000}
          className="min-h-[88px] w-full resize-y rounded-[var(--radius-mobile-input)] border border-hairline bg-bg px-3.5 py-3 text-base text-ink placeholder:text-ink-tertiary focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-accent"
        />
        <NoteDictation
          disabled={recording || requesting || notes.length >= 1000}
          active={dictating}
          onActive={(active) => {
            setDictating(active);
            onCaptureChange(active);
          }}
          onText={(text) => {
            const combined = [notes, text].filter(Boolean).join(" ");
            setTruncated(combined.length > 1000);
            onNotesChange(combined.slice(0, 1000));
          }}
        />
        {truncated ? (
          <p role="alert" className="text-sm text-danger">
            {t("step3.truncated")}
          </p>
        ) : null}
      </section>

      <div className="rounded-[var(--radius-mobile-input)] border border-hairline bg-bg-grouped px-3.5 py-2.5 text-[13px] leading-[18px] text-ink-secondary">
        {readinessSummary}
      </div>
    </div>
  );
}
