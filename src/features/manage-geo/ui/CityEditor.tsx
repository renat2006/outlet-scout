"use client";

import { useTranslations } from "next-intl";
import { type FormEvent, useActionState, useEffect, useRef, useState, useTransition } from "react";
import type { CitySearchCandidate, CitySummary } from "@/entities/geo";
import { Button, Search, Select, Sheet, Switch, TextField } from "@/shared/ui";
import { saveCity } from "../api/actions";
import { INITIAL_GEO_ACTION_STATE } from "../model/action-state";

interface CityEditorProps {
  open: boolean;
  onClose: () => void;
  countryId: string;
  countryIso: string;
  city: CitySummary | null;
  defaultLat?: number;
  defaultLng?: number;
  onSaved?: () => void;
}

const ZOOM_OPTIONS = Array.from({ length: 16 }, (_, index) => {
  const value = String(index + 3);
  return { value, label: value };
});

export function CityEditor({
  open,
  onClose,
  countryId,
  countryIso,
  city,
  defaultLat,
  defaultLng,
  onSaved,
}: CityEditorProps) {
  const t = useTranslations("admin");
  const [state, formAction, isActionPending] = useActionState(saveCity, INITIAL_GEO_ACTION_STATE);
  const [isSubmitPending, startSubmitTransition] = useTransition();
  const isPending = isActionPending || isSubmitPending;
  const formRef = useRef<HTMLFormElement>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [candidates, setCandidates] = useState<CitySearchCandidate[]>([]);
  const [searching, setSearching] = useState(false);
  const searchReqRef = useRef(0);

  const [nameEn, setNameEn] = useState(city?.nameI18n.en ?? "");
  const [nameId, setNameId] = useState(city?.nameI18n.id ?? "");
  const [nameRu, setNameRu] = useState(city?.nameI18n.ru ?? "");
  const [slug, setSlug] = useState(city?.slug ?? "");
  const [centerLat, setCenterLat] = useState(
    city ? String(city.centerLat) : defaultLat !== undefined ? String(defaultLat) : "",
  );
  const [centerLng, setCenterLng] = useState(
    city ? String(city.centerLng) : defaultLng !== undefined ? String(defaultLng) : "",
  );
  const [bboxSouth, setBboxSouth] = useState(city?.bboxSouth ? String(city.bboxSouth) : "");
  const [bboxNorth, setBboxNorth] = useState(city?.bboxNorth ? String(city.bboxNorth) : "");
  const [bboxWest, setBboxWest] = useState(city?.bboxWest ? String(city.bboxWest) : "");
  const [bboxEast, setBboxEast] = useState(city?.bboxEast ? String(city.bboxEast) : "");
  const [defaultZoom, setDefaultZoom] = useState(String(city?.defaultZoom ?? 12));
  const [isActive, setIsActive] = useState(city ? city.isActive : true);
  const [autoDiscover, setAutoDiscover] = useState(!city);

  useEffect(() => {
    if (!state.ok) return;
    if (onSaved) {
      onSaved();
    } else {
      onClose();
    }
  }, [state.ok, onSaved, onClose]);

  useEffect(() => {
    const q = searchQuery.trim();
    if (q.length < 2) {
      setCandidates([]);
      setSearching(false);
      return;
    }

    const reqId = ++searchReqRef.current;
    setSearching(true);
    const timer = window.setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/geo/search?kind=city&countryIso=${encodeURIComponent(countryIso)}&q=${encodeURIComponent(q)}`,
        );
        if (reqId !== searchReqRef.current) return;
        const data = (await res.json().catch(() => null)) as {
          cities?: CitySearchCandidate[];
        } | null;
        setCandidates(data?.cities ?? []);
      } catch {
        if (reqId === searchReqRef.current) setCandidates([]);
      } finally {
        if (reqId === searchReqRef.current) setSearching(false);
      }
    }, 280);

    return () => window.clearTimeout(timer);
  }, [searchQuery, countryIso]);

  const applyCandidate = (candidate: CitySearchCandidate) => {
    setNameEn(candidate.nameEn);
    setNameId(candidate.nameId);
    setNameRu(candidate.nameRu);
    setSlug(candidate.slug);
    setCenterLat(String(candidate.centerLat));
    setCenterLng(String(candidate.centerLng));
    setBboxSouth(String(candidate.bboxSouth));
    setBboxNorth(String(candidate.bboxNorth));
    setBboxWest(String(candidate.bboxWest));
    setBboxEast(String(candidate.bboxEast));
    setDefaultZoom(String(candidate.defaultZoom));
    setSearchQuery("");
    setCandidates([]);
  };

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
      if (key === "slug") return t("errors.slugInvalid");
    }
    return t(`errors.${code}`);
  };

  const hasFieldErrors = Boolean(state.fieldErrors && Object.keys(state.fieldErrors).length > 0);

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={city ? t("geo.editCityTitle") : t("geo.addCityTitle")}
      closeLabel={t("geo.cancel")}
    >
      <form
        ref={formRef}
        onSubmit={handleSubmit}
        className="flex max-h-[75dvh] flex-col gap-4 overflow-y-auto pr-1"
      >
        <input type="hidden" name="countryId" value={countryId} />
        {city ? <input type="hidden" name="id" value={city.id} /> : null}
        <input type="hidden" name="bboxSouth" value={bboxSouth} />
        <input type="hidden" name="bboxNorth" value={bboxNorth} />
        <input type="hidden" name="bboxWest" value={bboxWest} />
        <input type="hidden" name="bboxEast" value={bboxEast} />

        {!city ? (
          <div className="flex flex-col gap-2">
            <div className="relative">
              <TextField
                label={t("geo.autoCitySearchLabel")}
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder={t("geo.autoCitySearchPlaceholder")}
                helperText={searching ? t("geo.searchingCities") : undefined}
                className="pl-10"
              />
              <Search
                className="pointer-events-none absolute top-[38px] left-3.5 size-4 text-ink-secondary"
                aria-hidden="true"
              />
            </div>

            {candidates.length > 0 ? (
              <div className="flex max-h-52 flex-col divide-y divide-hairline overflow-y-auto rounded-xl border border-hairline bg-bg">
                {candidates.map((cand) => (
                  <button
                    key={cand.osmId}
                    type="button"
                    onClick={() => applyCandidate(cand)}
                    className="flex min-h-[48px] w-full cursor-pointer flex-col justify-center px-3.5 py-2 text-left transition-colors hover:bg-fill focus-visible:outline-2 focus-visible:outline-accent"
                  >
                    <span className="text-sm font-medium text-ink">
                      {cand.nameRu || cand.nameEn} ({cand.nameEn})
                    </span>
                    <span className="truncate text-xs text-ink-secondary">{cand.displayName}</span>
                  </button>
                ))}
              </div>
            ) : null}
          </div>
        ) : null}

        {nameEn ? (
          <div className="rounded-xl border border-hairline bg-bg-grouped px-3.5 py-2.5 text-sm">
            <p className="font-semibold text-ink">
              {nameRu || nameEn} ·{" "}
              <span className="font-normal text-ink-secondary">{slug || nameEn.toLowerCase()}</span>
            </p>
            {centerLat && centerLng ? (
              <p className="mt-0.5 text-xs text-ink-secondary">
                {Number(centerLat).toFixed(4)}, {Number(centerLng).toFixed(4)}
              </p>
            ) : null}
          </div>
        ) : null}

        {!city ? (
          <Switch
            name="autoDiscover"
            label={t("geo.autoDiscoverOnCreate")}
            checked={autoDiscover}
            onChange={(event) => setAutoDiscover(event.target.checked)}
          />
        ) : null}

        <details
          open={Boolean(city) || hasFieldErrors}
          className="rounded-xl border border-hairline p-3"
        >
          <summary className="min-h-[44px] cursor-pointer py-2 text-sm font-medium text-ink-secondary">
            {t("geo.autoParamsDetails")}
          </summary>

          <div className="flex flex-col gap-3 pt-2">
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
              name="slug"
              label={t("geo.fields.slug")}
              value={slug}
              onChange={(event) => setSlug(event.target.value)}
              placeholder="surabaya"
              helperText={t("geo.fields.slugHelper")}
              error={fieldError("slug")}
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
          </div>
        </details>

        <Switch
          name="isActive"
          label={t("geo.fields.visibleToAgents")}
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
            disabled={!nameEn.trim()}
            loading={isPending}
          >
            {t("geo.save")}
          </Button>
        </div>
      </form>
    </Sheet>
  );
}
