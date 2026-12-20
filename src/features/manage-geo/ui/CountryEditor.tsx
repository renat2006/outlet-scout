"use client";

import { useLocale, useTranslations } from "next-intl";
import {
  type FormEvent,
  useActionState,
  useEffect,
  useMemo,
  useRef,
  useState,
  useTransition,
} from "react";
import type { CountrySummary } from "@/entities/geo";
import { findIsoCountryPreset, getLocalizedCountryNames, ISO_COUNTRIES } from "@/shared/lib";
import { Button, Select, Sheet, Switch, TextField } from "@/shared/ui";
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
  const locale = useLocale();
  const [state, formAction, isActionPending] = useActionState(
    saveCountry,
    INITIAL_GEO_ACTION_STATE,
  );
  const [isSubmitPending, startSubmitTransition] = useTransition();
  const isPending = isActionPending || isSubmitPending;
  const formRef = useRef<HTMLFormElement>(null);

  const [selectedPresetIso, setSelectedPresetIso] = useState(country?.isoCode ?? "");
  const [isoCode, setIsoCode] = useState(country?.isoCode ?? "");
  const [currency, setCurrency] = useState(country?.currency ?? "");
  const [defaultLocale, setDefaultLocale] = useState(country?.defaultLocale ?? "en");
  const [timezone, setTimezone] = useState(country?.timezone ?? "Asia/Jakarta");
  const [nameEn, setNameEn] = useState(country?.nameI18n.en ?? "");
  const [nameId, setNameId] = useState(country?.nameI18n.id ?? "");
  const [nameRu, setNameRu] = useState(country?.nameI18n.ru ?? "");
  const [centerLat, setCenterLat] = useState(country ? String(country.centerLat) : "");
  const [centerLng, setCenterLng] = useState(country ? String(country.centerLng) : "");
  const [defaultZoom, setDefaultZoom] = useState(String(country?.defaultZoom ?? 5));
  const [isActive, setIsActive] = useState(country ? country.isActive : true);

  const presetOptions = useMemo(() => {
    const items = ISO_COUNTRIES.map((item) => {
      const names = getLocalizedCountryNames(item.isoCode);
      const display = locale === "ru" ? names.ru : locale === "id" ? names.id : names.en;
      return {
        value: item.isoCode,
        label: `${display} (${item.isoCode} · ${item.currency})`,
      };
    }).sort((a, b) => a.label.localeCompare(b.label, locale));

    return [{ value: "", label: t("geo.autoCountryPlaceholder") }, ...items];
  }, [locale, t]);

  const applyCountryPreset = (nextIso: string) => {
    setSelectedPresetIso(nextIso);
    const preset = findIsoCountryPreset(nextIso);
    if (!preset) return;
    const names = getLocalizedCountryNames(preset.isoCode);
    setIsoCode(preset.isoCode);
    setCurrency(preset.currency);
    setDefaultLocale(preset.defaultLocale);
    setTimezone(preset.timezone);
    setNameEn(names.en);
    setNameId(names.id);
    setNameRu(names.ru);
    setCenterLat(String(preset.centerLat));
    setCenterLng(String(preset.centerLng));
    setDefaultZoom(String(preset.defaultZoom));
  };

  useEffect(() => {
    if (!state.ok) return;
    if (state.savedIsoCode && onSaved) {
      onSaved(state.savedIsoCode);
    } else {
      onClose();
    }
  }, [state.ok, state.savedIsoCode, onSaved, onClose]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startSubmitTransition(() => {
      formAction(formData);
    });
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

  const hasFieldErrors = Boolean(state.fieldErrors && Object.keys(state.fieldErrors).length > 0);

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

        {!country ? (
          <Select
            label={t("geo.autoCountryLabel")}
            value={selectedPresetIso}
            onChange={(event) => applyCountryPreset(event.target.value)}
            options={presetOptions}
          />
        ) : null}

        {isoCode && nameEn ? (
          <div className="rounded-xl border border-hairline bg-bg-grouped px-3.5 py-2.5 text-sm">
            <p className="font-semibold text-ink">
              {nameRu || nameEn} ({isoCode})
            </p>
            <p className="mt-0.5 text-xs text-ink-secondary">
              {currency} · {timezone} · {nameEn} / {nameId}
            </p>
          </div>
        ) : null}

        <details
          open={Boolean(country) || hasFieldErrors}
          className="rounded-xl border border-hairline p-3"
        >
          <summary className="min-h-[44px] cursor-pointer py-2 text-sm font-medium text-ink-secondary">
            {t("geo.autoParamsDetails")}
          </summary>

          <div className="flex flex-col gap-3 pt-2">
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
          </div>
        </details>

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
          <Button
            type="submit"
            variant="primary"
            size="desktop"
            disabled={!isoCode.trim() || !nameEn.trim()}
            loading={isPending}
          >
            {t("geo.save")}
          </Button>
        </div>
      </form>
    </Sheet>
  );
}
