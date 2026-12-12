"use client";

import { useState, useTransition } from "react";
import type { CitySummary, CountrySummary } from "@/entities/geo";
import { useRouter } from "@/shared/i18n";
import { Button, Plus } from "@/shared/ui";
import { setCityArchived, setCountryArchived } from "../api/actions";
import { CityEditor } from "./CityEditor";
import { CountryEditor } from "./CountryEditor";

export function CountryEditorTrigger({
  mode,
  country,
  label,
}: {
  mode: "create" | "edit";
  country?: CountrySummary;
  label: string;
}) {
  const [open, setOpen] = useState(false);
  const router = useRouter();

  return (
    <>
      <Button
        variant="secondary"
        size="desktop"
        fullWidth={mode === "create"}
        icon={
          mode === "create" ? <Plus className="size-4 shrink-0" aria-hidden="true" /> : undefined
        }
        onClick={() => setOpen(true)}
      >
        {label}
      </Button>
      {open ? (
        <CountryEditor
          open
          country={country ?? null}
          onClose={() => setOpen(false)}
          onSaved={(isoCode) => {
            setOpen(false);
            router.replace(`/admin/geo?country=${encodeURIComponent(isoCode)}`);
            router.refresh();
          }}
        />
      ) : null}
    </>
  );
}

export function CityEditorTrigger({
  mode,
  countryId,
  city,
  defaultLat,
  defaultLng,
  label,
}: {
  mode: "create" | "edit";
  countryId: string;
  city?: CitySummary;
  defaultLat?: number;
  defaultLng?: number;
  label: string;
}) {
  const [open, setOpen] = useState(false);
  const router = useRouter();

  return (
    <>
      <Button
        variant={mode === "create" ? "primary" : "ghost"}
        size="desktop"
        icon={
          mode === "create" ? <Plus className="size-4 shrink-0" aria-hidden="true" /> : undefined
        }
        onClick={() => setOpen(true)}
      >
        {label}
      </Button>
      {open ? (
        <CityEditor
          open
          countryId={countryId}
          city={city ?? null}
          defaultLat={defaultLat}
          defaultLng={defaultLng}
          onClose={() => setOpen(false)}
          onSaved={() => {
            setOpen(false);
            router.refresh();
          }}
        />
      ) : null}
    </>
  );
}

export function ArchiveToggleButton({
  entity,
  id,
  archived,
  archiveLabel,
  confirmLabel,
  cancelLabel,
  restoreLabel,
}: {
  entity: "country" | "city";
  id: string;
  archived: boolean;
  archiveLabel: string;
  confirmLabel: string;
  cancelLabel: string;
  restoreLabel: string;
}) {
  const [confirming, setConfirming] = useState(false);
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  const runToggle = () => {
    startTransition(async () => {
      const action = entity === "country" ? setCountryArchived : setCityArchived;
      await action(id, !archived);
      setConfirming(false);
      router.refresh();
    });
  };

  if (!archived && confirming) {
    return (
      <span className="inline-flex items-center gap-1">
        <Button
          type="button"
          variant="destructive"
          size="desktop"
          loading={isPending}
          onClick={runToggle}
        >
          {confirmLabel}
        </Button>
        <Button
          type="button"
          variant="secondary"
          size="desktop"
          disabled={isPending}
          onClick={() => setConfirming(false)}
        >
          {cancelLabel}
        </Button>
      </span>
    );
  }

  return (
    <Button
      type="button"
      variant="ghost"
      size="desktop"
      loading={isPending}
      onClick={() => {
        if (archived) {
          runToggle();
        } else {
          setConfirming(true);
        }
      }}
      className={archived ? "text-accent" : "text-ink-secondary hover:text-ink"}
    >
      {archived ? restoreLabel : archiveLabel}
    </Button>
  );
}
