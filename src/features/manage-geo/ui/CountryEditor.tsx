"use client";

import { useTranslations } from "next-intl";
import { type FormEvent, useActionState, useEffect, useRef, useState, useTransition } from "react";
import type { CountrySummary } from "@/entities/geo";
import { parseGoogleMapsCoordinates } from "@/shared/lib";
import { Button, ExternalLink, Select, Sheet, Switch, TextField } from "@/shared/ui";
import { saveCountry } from "../api/actions";
import { INITIAL_GEO_ACTION_STATE } from "../model/action-state";

interface CountryEditorProps {
  open: boolean;
  onClose: () => void;
  country: CountrySummary | null;
  onSaved?: (isoCode: string) => void;
}

const ZOOM_OPTIONS = Array.from({ length: 17 }, (_, index) => {
  const value = String(index + 2);
  return { value, label: value };
});

const LOCALE_OPTIONS = [
  { value: "en", label: "English (en)" },
  { value: "id", label: "Bahasa Indonesia (id)" },
  { value: "ru", label: "Русский (ru)" },
] as const;

export function CountryEditor({ open, onClose, country, onSaved }: CountryEditorProps) {
  const t = useTranslations("admin");
  const [state, formAction, isActionPending] = useActionState(
    saveCountry,
    INITIAL_GEO_ACTION_STATE,
  );
  const [isSubmitPending, startSubmitTransition] = useTransition();
  const isPending = isActionPending || isSubmitPending;
  const formRef = useRef<HTMLFormElement>(null);

  const [isoCode, setIsoCode] = useState(country?.isoCode ?? "");
  const [currency, setCurrency] = useState(country?.currency ?? "");
  const [defaultLocale, setDefaultLocale] = useState(country?.defaultLocale ?? "en");
  const [timezone, setTimezone] = useState(country?.timezone ?? "");
  const [nameEn, setNameEn] = useState(country?.nameI18n.en ?? "");
  const [nameId, setNameId] = useState(country?.nameI18n.id ?? "");
  const [nameRu, setNameRu] = useState(country?.nameI18n.ru ?? "");
  const [mapsLink, setMapsLink] = useState("");
  const [mapsError, setMapsError] = useState<string | undefined>(undefined);
  const [resolvingMaps, setResolvingMaps] = useState(false);
  const resolveReqRef = useRef(0);
  const [centerLat, setCenterLat] = useState(country ? String(country.centerLat) : "");
  const [centerLng, setCenterLng] = useState(country ? String(country.centerLng) : "");
  const [defaultZoom, setDefaultZoom] = useState(String(country?.defaultZoom ?? 5));
  const [isActive, setIsActive] = useState(country ? country.isActive : true);

  useEffect(() => {
    if (!state.ok) return;
    if (state.savedIsoCode && onSaved) {
      onSaved(state.savedIsoCode);
    } else {
      onClose();
    }
  }, [state.ok, state.savedIsoCode, onSaved, onClose]);

  useEffect(() => {
    if (!state.fieldErrors) return;
    const firstInvalid = formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]');
    if (firstInvalid) {
      firstInvalid.scrollIntoView({ block: "nearest" });
      firstInvalid.focus();
    }
  }, [state.fieldErrors]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    // Prevent React 19 automatic form.reset() on failed server action so all select/input edits persist.
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startSubmitTransition(() => {
      formAction(formData);
    });
  };

  const handleMapsLinkChange = async (value: string) => {
    const reqId = ++resolveReqRef.current;
    setMapsLink(value);
    const trimmed = value.trim();
    if (!trimmed) {
      setResolvingMaps(false);
      setMapsError(undefined);
      return;
    }
    const parsed = parseGoogleMapsCoordinates(trimmed);
    if (parsed) {
      setResolvingMaps(false);
      setCenterLat(String(parsed.lat));
      setCenterLng(String(parsed.lng));
      setMapsError(undefined);
      return;
    }
    if (trimmed.startsWith("https://")) {
      setResolvingMaps(true);
      setMapsError(undefined);
      try {
        const res = await fetch("/api/geo/resolve-maps-url", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ url: trimmed }),
        });
        if (reqId !== resolveReqRef.current) return;
        const data = (await res.json().catch(() => null)) as
          | { ok: true; lat: number; lng: number }
          | { ok: false }
          | null;
        if (res.ok && data?.ok) {
          setCenterLat(String(data.lat));
          setCenterLng(String(data.lng));
          setMapsError(undefined);
        } else {
          setMapsError(t("errors.parseFailed"));
        }
      } catch {
        if (reqId === resolveReqRef.current) {
          setMapsError(t("errors.parseFailed"));
        }
      } finally {
        if (reqId === resolveReqRef.current) {
          setResolvingMaps(false);
        }
      }
      return;
    }
    setMapsError(t("errors.parseFailed"));
  };

  const fieldError = (key: string) => {
    const code = state.fieldErrors?.[key];
    if (!code) return undefined;
    if (code === "invalid") {
      if (key === "centerLat") return t("errors.latRange");
      if (key === "centerLng") return t("errors.lngRange");
      if (key === "isoCode") return t("errors.isoInvalid");
      if (key === "currency") return t("errors.currencyInvalid");
      if (key === "timezone") return t("errors.timezoneInvalid");
    }
    return t(`errors.${code}`);
  };

  const parsedLat = centerLat.trim() === "" ? Number.NaN : Number(centerLat);
  const parsedLng = centerLng.trim() === "" ? Number.NaN : Number(centerLng);
  const parsedZoom = Number.parseInt(defaultZoom, 10);
  const mapPreviewHref =
    Number.isFinite(parsedLat) &&
    Number.isFinite(parsedLng) &&
    parsedLat >= -90 &&
    parsedLat <= 90 &&
    parsedLng >= -180 &&
    parsedLng <= 180 &&
    Number.isInteger(parsedZoom)
      ? `https://www.google.com/maps/@${parsedLat},${parsedLng},${parsedZoom}z`
      : null;

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={country ? t("geo.editCountryTitle") : t("geo.addCountryTitle")}
      closeLabel={t("geo.cancel")}
    >
      <form
        ref={formRef}
        onSubmit={handleSubmit}
        className="flex max-h-[75dvh] flex-col gap-4 overflow-y-auto pr-1"
      >
        {country ? <input type="hidden" name="id" value={country.id} /> : null}

        <div className="grid grid-cols-2 gap-3">
          <TextField
            name="isoCode"
            label={t("geo.fields.isoCode")}
            value={isoCode}
            onChange={(event) => setIsoCode(event.target.value)}
            placeholder="ID"
            maxLength={2}
            required
            error={fieldError("isoCode")}
          />
          <TextField
            name="currency"
            label={t("geo.fields.currency")}
            value={currency}
            onChange={(event) => setCurrency(event.target.value)}
            placeholder="IDR"
            maxLength={3}
            required
            error={fieldError("currency")}
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Select
            name="defaultLocale"
            label={t("geo.fields.defaultLocale")}
            value={defaultLocale}
            onChange={(event) => setDefaultLocale(event.target.value)}
            options={LOCALE_OPTIONS}
            error={fieldError("defaultLocale")}
          />
          <TextField
            name="timezone"
            label={t("geo.fields.timezone")}
            value={timezone}
            onChange={(event) => setTimezone(event.target.value)}
            placeholder="Asia/Jakarta"
            required
            error={fieldError("timezone")}
          />
        </div>

        <TextField
          name="nameEn"
          label={t("geo.fields.nameEn")}
          value={nameEn}
          onChange={(event) => setNameEn(event.target.value)}
          required
          error={fieldError("nameEn")}
        />

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <TextField
            name="nameId"
            label={t("geo.fields.nameId")}
            value={nameId}
            onChange={(event) => setNameId(event.target.value)}
            error={fieldError("nameId")}
          />
          <TextField
            name="nameRu"
            label={t("geo.fields.nameRu")}
            value={nameRu}
            onChange={(event) => setNameRu(event.target.value)}
            error={fieldError("nameRu")}
          />
        </div>

        <TextField
          label={t("geo.fields.mapsLink")}
          value={mapsLink}
          onChange={(event) => void handleMapsLinkChange(event.target.value)}
          placeholder="https://www.google.com/maps/@-2.5,118.0,5z"
          helperText={resolvingMaps ? "..." : undefined}
          error={mapsError}
        />

        <div className="grid grid-cols-2 gap-3">
          <TextField
            name="centerLat"
            label={t("geo.fields.centerLat")}
            inputMode="decimal"
            value={centerLat}
            onChange={(event) => setCenterLat(event.target.value)}
            required
            error={fieldError("centerLat")}
          />
          <TextField
            name="centerLng"
            label={t("geo.fields.centerLng")}
            inputMode="decimal"
            value={centerLng}
            onChange={(event) => setCenterLng(event.target.value)}
            required
            error={fieldError("centerLng")}
          />
        </div>

        <Select
          name="defaultZoom"
          label={t("geo.fields.defaultZoom")}
          value={defaultZoom}
          onChange={(event) => setDefaultZoom(event.target.value)}
          options={ZOOM_OPTIONS}
          error={fieldError("defaultZoom")}
        />

        {mapPreviewHref ? (
          <a
            href={mapPreviewHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] items-center gap-2 text-sm font-medium text-accent hover:underline"
          >
            <ExternalLink className="size-4 shrink-0" aria-hidden="true" />
            {t("geo.openInMaps")}
          </a>
        ) : null}

        <Switch
          name="isActive"
          label={t("geo.fields.active")}
          checked={isActive}
          onChange={(event) => setIsActive(event.target.checked)}
        />

        {state.formError && !state.fieldErrors ? (
          <p role="alert" className="text-sm text-danger">
            {t(`errors.${state.formError}`)}
          </p>
        ) : null}

        <div className="flex items-center justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" size="desktop" onClick={onClose}>
            {t("geo.cancel")}
          </Button>
          <Button type="submit" variant="primary" size="desktop" loading={isPending}>
            {t("geo.save")}
          </Button>
        </div>
      </form>
    </Sheet>
  );
}
