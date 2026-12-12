"use client";

import { type ReactNode, useEffect, useId, useRef } from "react";
import { cn } from "../lib";
import { X } from "./icons";

export interface SheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  closeLabel?: string;
  children: ReactNode;
  className?: string;
}

export function Sheet({
  open,
  onClose,
  title,
  closeLabel = "Close",
  children,
  className,
}: SheetProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const backdropPointerDownRef = useRef(false);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      if (typeof dialog.showModal === "function") {
        dialog.showModal();
      } else {
        dialog.setAttribute("open", "");
      }
    } else if (!open && dialog.open) {
      if (typeof dialog.close === "function") {
        dialog.close();
      } else {
        dialog.removeAttribute("open");
      }
    }
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.preventDefault();
          onClose();
        }
      }}
      onPointerDown={(event) => {
        backdropPointerDownRef.current = event.target === dialogRef.current;
      }}
      onClick={(event) => {
        if (backdropPointerDownRef.current && event.target === dialogRef.current) {
          onClose();
        }
        backdropPointerDownRef.current = false;
      }}
      className={cn(
        "m-auto mb-0 max-h-[92dvh] w-full max-w-md overflow-hidden rounded-t-[24px] border-0 bg-bg p-0 text-ink shadow-[var(--shadow-float)]",
        "sm:mb-auto sm:rounded-[var(--radius-mobile-card)]",
        className,
      )}
    >
      <div className="flex max-h-[92dvh] flex-col gap-4 p-5">
        <div className="flex shrink-0 items-center justify-between gap-3">
          <h2 id={titleId} className="text-[22px] leading-7 font-semibold text-ink">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={closeLabel}
            className="inline-flex size-11 cursor-pointer items-center justify-center rounded-full text-ink-secondary hover:bg-fill focus-visible:outline-2 focus-visible:outline-accent"
          >
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
