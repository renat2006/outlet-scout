"use client";
import { useTranslations } from "next-intl";
import { useRef, useState } from "react";
import { ChevronLeft, ChevronRight, ExternalLink, X } from "@/shared/ui";

export function VisitPhotos({
  sources,
  slotLabels,
  caption,
}: {
  sources: string[];
  slotLabels?: Array<string | null>;
  caption: string;
}) {
  const t = useTranslations("admin.visits.drawer");
  const dialog = useRef<HTMLDialogElement>(null);
  const [index, setIndex] = useState(0);
  const src = sources[index];
  if (!src) return null;
  const activeSlotLabel = slotLabels?.[index] ?? null;
  const move = (step: number) => setIndex((i) => (i + step + sources.length) % sources.length);
  const control =
    "inline-flex size-12 shrink-0 cursor-pointer items-center justify-center rounded-full bg-white/10 hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-white";
  return (
    <>
      <div className="grid grid-cols-2 gap-2.5">
        {sources.map((url, i) => {
          const badge = slotLabels?.[i] ?? null;
          return (
            <button
              type="button"
              aria-haspopup="dialog"
              key={url}
              onClick={() => {
                setIndex(i);
                dialog.current?.showModal();
              }}
              aria-label={
                badge
                  ? `${badge} — ${t("openPhoto", { index: i + 1 })}`
                  : t("openPhoto", { index: i + 1 })
              }
              className="group relative flex min-h-11 cursor-zoom-in flex-col overflow-hidden rounded-xl border border-hairline bg-bg text-left focus-visible:outline-2 focus-visible:outline-accent"
            >
              {/* biome-ignore lint/performance/noImgElement: authenticated private photos */}
              <img
                src={url}
                loading="lazy"
                alt={badge ? "" : t("photoAlt", { index: i + 1 })}
                className="aspect-[4/3] w-full bg-fill object-cover motion-safe:transition-transform motion-safe:group-hover:scale-105"
              />
              {badge ? (
                <span className="px-2.5 py-1.5 text-xs font-medium text-ink-secondary">
                  {badge}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>
      <dialog
        ref={dialog}
        aria-label={t("photosHeading")}
        className="fixed inset-0 m-auto h-dvh max-h-none w-screen max-w-none bg-transparent p-0 text-white backdrop:bg-black/95 open:flex open:flex-col open:gap-3 open:p-4 sm:open:p-7"
        onKeyDown={(event) => {
          if (event.key === "ArrowLeft") move(-1);
          if (event.key === "ArrowRight") move(1);
        }}
      >
        <div className="flex items-center justify-between gap-3">
          <span aria-live="polite" className="text-sm tabular-nums">
            {index + 1} / {sources.length}
            {activeSlotLabel ? ` · ${activeSlotLabel}` : ""}
          </span>
          <a
            href={src}
            target="_blank"
            rel="noopener noreferrer"
            className="ml-auto inline-flex min-h-12 items-center gap-2 px-2 text-sm"
          >
            {t("original")}
            <ExternalLink className="size-4" aria-hidden="true" />
          </a>
          <button
            type="button"
            className={control}
            aria-label={t("closePhoto")}
            onClick={() => dialog.current?.close()}
          >
            <X aria-hidden="true" />
          </button>
        </div>
        <button
          type="button"
          aria-label={t("closePhoto")}
          className="flex min-h-0 flex-1 cursor-zoom-out items-center justify-center"
          onClick={() => dialog.current?.close()}
        >
          {/* biome-ignore lint/performance/noImgElement: preserve original resolution for inspection */}
          <img
            key={src}
            src={src}
            alt={activeSlotLabel ?? t("photoAlt", { index: index + 1 })}
            className="max-h-full max-w-full object-contain"
          />
        </button>
        <div className="flex items-center justify-center gap-3 pb-[env(safe-area-inset-bottom)]">
          {sources.length > 1 ? (
            <button
              className={control}
              type="button"
              aria-label={t("prevPhoto")}
              onClick={() => move(-1)}
            >
              <ChevronLeft aria-hidden="true" />
            </button>
          ) : null}
          <p className="min-w-0 max-w-2xl text-center text-sm wrap-anywhere">{caption}</p>
          {sources.length > 1 ? (
            <button
              className={control}
              type="button"
              aria-label={t("nextPhoto")}
              onClick={() => move(1)}
            >
              <ChevronRight aria-hidden="true" />
            </button>
          ) : null}
        </div>
      </dialog>
    </>
  );
}
