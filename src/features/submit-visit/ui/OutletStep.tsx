"use client";

import { useTranslations } from "next-intl";
import { type Dispatch, type SetStateAction, useMemo, useRef, useState } from "react";
import type { AgentCityOption } from "@/entities/geo";
import type { OutletListItem } from "@/entities/outlet";
import {
  haversineMeters,
  MAX_CITY_OUTLET_RADIUS_METERS,
  parseGoogleMapsCoordinates,
} from "@/shared/lib";
import {
  Button,
  ExternalLink,
  LocateFixed,
  Plus,
  RefreshCw,
  Search,
  Segmented,
  Select,
  TextField,
} from "@/shared/ui";
import type { GpsWarmupState } from "../lib/use-gps-warmup";
import { LocationPicker } from "./LocationPicker";

export interface NewOutletDraft {
  storeName: string;
  mallName: string;
  floor: string;
  unitNo: string;
  lat: string;
  lng: string;
  gmapsUrl: string;
  locationSource: "agent_gmaps" | "agent_gps" | "agent_manual";
}

interface OutletStepProps {
  locale: string;
  cities: AgentCityOption[];
  selectedCityId: string;
  onCityChange: (cityId: string) => void;
  cityLoading: boolean;
  outlets: OutletListItem[];
  mode: "existing" | "new";
  onModeChange: (mode: "existing" | "new") => void;
  selectedOutletId: string;
  onSelectOutlet: (id: string) => void;
  newOutlet: NewOutletDraft;
  onNewOutletChange: Dispatch<SetStateAction<NewOutletDraft>>;
  gpsState: GpsWarmupState;
}

function resolveLocalizedCityName(city: AgentCityOption, locale: string): string {
  if (locale === "id" && city.nameI18n.id) return city.nameI18n.id;
  if (locale === "ru" && city.nameI18n.ru) return city.nameI18n.ru;
  return city.nameI18n.en;
}

export function OutletStep({
  locale,
  cities,
  selectedCityId,
  onCityChange,
  cityLoading,
  outlets,
  mode,
  onModeChange,
  selectedOutletId,
  onSelectOutlet,
  newOutlet,
  onNewOutletChange,
  gpsState,
}: OutletStepProps) {
  const t = useTranslations("visit");
  const [remainingOnly, setRemainingOnly] = useState(false);
  const [showMap, setShowMap] = useState(false);
  const remaining = outlets.filter((item) => !item.visited).length;
  const [query, setQuery] = useState("");
  const [mapsInput, setMapsInput] = useState(newOutlet.gmapsUrl);
  const [mapsError, setMapsError] = useState<string | undefined>(undefined);
  const [resolvingLink, setResolvingLink] = useState(false);
  const resolveRequestIdRef = useRef(0);

  const gpsFix = gpsState.fix;
  const selectedCity = useMemo(
    () => cities.find((city) => city.id === selectedCityId) ?? null,
    [cities, selectedCityId],
  );

  const cityOptions = useMemo(
    () =>
      cities.map((city) => ({
        value: city.id,
        label: resolveLocalizedCityName(city, locale),
      })),
    [cities, locale],
  );

  const modeOptions = useMemo(
    () =>
      [
        { value: "existing", label: t("step1.modeExisting") },
        { value: "new", label: t("step1.modeNew") },
      ] as const,
    [t],
  );

  const { visibleOutlets, hasDirectSearchMatch } = useMemo(() => {
    const q = query.trim().toLowerCase();
    const matches = q
      ? outlets.filter(
          (item) =>
            item.storeName.toLowerCase().includes(q) ||
            (item.mallName?.toLowerCase().includes(q) ?? false) ||
            (item.floor?.toLowerCase().includes(q) ?? false) ||
            (item.unitNo?.toLowerCase().includes(q) ?? false),
        )
      : outlets;

    const matched = remainingOnly ? matches.filter((item) => !item.visited) : matches;
    // Keep any already-selected store visible at the top even if the search query changes,
    // so an agent never proceeds with a hidden selection.
    const selectedOutsideSearch =
      (q || remainingOnly) &&
      selectedOutletId &&
      !matched.some((item) => item.id === selectedOutletId)
        ? outlets.find((item) => item.id === selectedOutletId)
        : undefined;

    const combined = selectedOutsideSearch ? [selectedOutsideSearch, ...matched] : matched;

    const sorted = combined
      .map((item) => ({
        outlet: item,
        pinned: selectedOutsideSearch?.id === item.id,
        distanceM: gpsFix ? haversineMeters(gpsFix, { lat: item.lat, lng: item.lng }) : null,
      }))
      .sort((a, b) => {
        if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
        if (a.distanceM !== null && b.distanceM !== null) return a.distanceM - b.distanceM;
        return a.outlet.storeName.localeCompare(b.outlet.storeName);
      });

    return { visibleOutlets: sorted, hasDirectSearchMatch: matches.length > 0 };
  }, [outlets, query, gpsFix, selectedOutletId, remainingOnly]);

  const kilometers = new Intl.NumberFormat(locale, {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
  const formatDistance = (meters: number): string => {
    if (meters < 1000) return t("step1.distanceMeters", { meters });
    return t("step1.distanceKm", { km: kilometers.format(meters / 1000) });
  };

  const clearMapsCoordinates = () => {
    onNewOutletChange((prev) => ({
      ...prev,
      lat: "",
      lng: "",
      gmapsUrl: "",
      locationSource: "agent_manual",
    }));
  };

  const applyMapsInput = async (rawValue: string) => {
    const requestId = ++resolveRequestIdRef.current;
    setShowMap(false);
    setResolvingLink(false);
    setMapsInput(rawValue);
    const trimmed = rawValue.trim();
    if (!trimmed) {
      setResolvingLink(false);
      setMapsError(undefined);
      onNewOutletChange((prev) =>
        prev.locationSource === "agent_gmaps"
          ? {
              ...prev,
              lat: "",
              lng: "",
              gmapsUrl: "",
              locationSource: "agent_manual",
            }
          : prev,
      );
      return;
    }

    const local = parseGoogleMapsCoordinates(trimmed);
    if (local) {
      setResolvingLink(false);
      setMapsError(undefined);
      onNewOutletChange((prev) => ({
        ...prev,
        lat: String(local.lat),
        lng: String(local.lng),
        gmapsUrl: trimmed.startsWith("https://") ? trimmed : "",
        locationSource: "agent_gmaps",
      }));
      return;
    }

    // Invalidate any stale coordinates immediately while resolving or when invalid.
    clearMapsCoordinates();

    if (trimmed.startsWith("https://")) {
      setResolvingLink(true);
      setMapsError(undefined);
      try {
        const res = await fetch("/api/geo/resolve-maps-url", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ url: trimmed }),
        });
        if (requestId !== resolveRequestIdRef.current) return;
        const data = (await res.json().catch(() => null)) as
          | { ok: true; lat: number; lng: number }
          | { ok: false }
          | null;
        if (res.ok && data?.ok) {
          onNewOutletChange((prev) => ({
            ...prev,
            lat: String(data.lat),
            lng: String(data.lng),
            gmapsUrl: trimmed,
            locationSource: "agent_gmaps",
          }));
          setMapsError(undefined);
        } else {
          setMapsError(t("step1.mapsParseFailed"));
        }
      } catch {
        if (requestId === resolveRequestIdRef.current) {
          setMapsError(t("step1.mapsParseFailed"));
        }
      } finally {
        if (requestId === resolveRequestIdRef.current) {
          setResolvingLink(false);
        }
      }
    } else {
      setMapsError(t("step1.mapsParseFailed"));
    }
  };

  const handleUseMyLocation = () => {
    setShowMap(false);
    if (!gpsFix) return;
    resolveRequestIdRef.current += 1;
    setResolvingLink(false);
    setMapsError(undefined);
    setMapsInput("");
    onNewOutletChange((prev) => ({
      ...prev,
      lat: gpsFix.lat.toFixed(6),
      lng: gpsFix.lng.toFixed(6),
      gmapsUrl: "",
      locationSource: "agent_gps",
    }));
  };

  const switchToNewWithPrefill = (prefillName?: string) => {
    onModeChange("new");
    if (prefillName) {
      onNewOutletChange((prev) =>
        prev.storeName.trim() ? prev : { ...prev, storeName: prefillName.trim() },
      );
    }
  };

  const parsedLat = newOutlet.lat.trim() === "" ? Number.NaN : Number(newOutlet.lat);
  const parsedLng = newOutlet.lng.trim() === "" ? Number.NaN : Number(newOutlet.lng);
  const hasValidCoordinates =
    !mapsError &&
    !resolvingLink &&
    Number.isFinite(parsedLat) &&
    Number.isFinite(parsedLng) &&
    parsedLat >= -90 &&
    parsedLat <= 90 &&
    parsedLng >= -180 &&
    parsedLng <= 180;

  const outsideSelectedCity =
    hasValidCoordinates &&
    selectedCity !== null &&
    haversineMeters(
      { lat: parsedLat, lng: parsedLng },
      { lat: selectedCity.centerLat, lng: selectedCity.centerLng },
    ) > MAX_CITY_OUTLET_RADIUS_METERS;

  const duplicate = hasValidCoordinates
    ? outlets.find(
        (o) =>
          o.storeName.trim().toLowerCase() === newOutlet.storeName.trim().toLowerCase() &&
          haversineMeters(o, { lat: parsedLat, lng: parsedLng }) <= 100,
      )
    : undefined;
  const mapPreviewHref = hasValidCoordinates
    ? `https://www.google.com/maps/@${parsedLat},${parsedLng},17z`
    : null;

  return (
    <div className="flex flex-col gap-4">
      {cities.length > 1 ? (
        <Select
          label={t("step1.cityLabel")}
          value={selectedCityId}
          disabled={cityLoading}
          options={cityOptions}
          onChange={(event) => onCityChange(event.target.value)}
        />
      ) : null}

      {outlets.length > 0 ? (
        <Segmented
          legend={t("step1.chooseOutlet")}
          options={modeOptions}
          value={mode}
          onChange={onModeChange}
        />
      ) : null}

      {mode === "existing" ? (
        <fieldset className="flex flex-col gap-3 border-0 p-0">
          <legend className="sr-only">{t("step1.chooseOutlet")}</legend>

          <label className="flex min-h-12 cursor-pointer items-center gap-3 text-sm font-medium text-ink">
            <input
              type="checkbox"
              className="size-5 accent-accent"
              checked={remainingOnly}
              onChange={(event) => setRemainingOnly(event.target.checked)}
            />
            {t("step1.remaining", { count: remaining, total: outlets.length })}
          </label>
          <div className="relative">
            <TextField
              label={t("step1.searchLabel")}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t("step1.searchPlaceholder")}
              className="pl-10"
            />
            <Search
              className="pointer-events-none absolute bottom-4 left-3.5 size-4 text-ink-secondary"
              aria-hidden="true"
            />
          </div>

          {!hasDirectSearchMatch && query.trim().length > 0 ? (
            <div className="flex flex-col gap-3 rounded-[var(--radius-mobile-card)] border border-hairline bg-bg-grouped p-4">
              <p className="text-sm text-ink-secondary">{t("step1.noSearchMatches")}</p>
              <Button
                type="button"
                variant="secondary"
                size="desktop"
                icon={<Plus className="size-4 shrink-0" aria-hidden="true" />}
                onClick={() => switchToNewWithPrefill(query)}
              >
                {t("step1.createFromQuery", { name: query.trim() })}
              </Button>
            </div>
          ) : null}

          {remainingOnly && hasDirectSearchMatch && !visibleOutlets.some((item) => !item.pinned) ? (
            <button
              type="button"
              className="min-h-12 text-sm text-accent"
              onClick={() => setRemainingOnly(false)}
            >
              {t("step1.showAll")}
            </button>
          ) : null}
          {outlets
            .filter((o) => o.id === selectedOutletId)
            .map((o) => (
              <a
                key={o.id}
                href={`https://www.google.com/maps/dir/?api=1&destination=${o.lat},${o.lng}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-accent-soft px-3 text-sm font-medium text-accent"
              >
                {t("step1.route", { name: o.storeName })}
                <ExternalLink className="size-4 shrink-0" aria-hidden="true" />
              </a>
            ))}
          {visibleOutlets.length > 0 ? (
            <div className="flex flex-col divide-y divide-hairline overflow-hidden rounded-[var(--radius-mobile-card)] border border-hairline bg-bg">
              {visibleOutlets.map(({ outlet, distanceM, pinned }) => {
                const checked = selectedOutletId === outlet.id;
                const subtitle = [
                  outlet.mallName,
                  [outlet.floor, outlet.unitNo].filter(Boolean).join(" · ") || null,
                ]
                  .filter(Boolean)
                  .join(" · ");

                return (
                  <label
                    key={outlet.id}
                    className={`flex min-h-[60px] cursor-pointer items-center justify-between gap-3 px-4 py-3 transition-colors ${
                      checked ? "bg-accent-soft" : "hover:bg-fill"
                    }`}
                  >
                    <span className="flex min-w-0 items-start gap-3">
                      <input
                        type="radio"
                        name="outlet-selection"
                        value={outlet.id}
                        checked={checked}
                        onChange={() => {
                          onModeChange("existing");
                          onSelectOutlet(outlet.id);
                        }}
                        className="mt-1 size-4 shrink-0 accent-accent"
                      />
                      <span className="min-w-0">
                        <span className="block text-[15px] leading-5 font-medium text-ink">
                          {outlet.storeName}
                        </span>
                        {subtitle ? (
                          <span className="block text-[13px] leading-[18px] text-ink-secondary">
                            {subtitle}
                          </span>
                        ) : null}
                        {checked ? (
                          <span className="block text-xs font-medium text-ink-secondary">
                            {t(outlet.visited ? "step1.visited" : "step1.unvisited")}
                          </span>
                        ) : null}
                        {pinned ? (
                          <span className="block text-xs font-medium text-accent">
                            {t("step1.selectedPinnedHint")}
                          </span>
                        ) : null}
                      </span>
                    </span>
                    {distanceM !== null ? (
                      <span className="shrink-0 text-[13px] font-medium text-ink-secondary">
                        {formatDistance(distanceM)}
                      </span>
                    ) : null}
                  </label>
                );
              })}
            </div>
          ) : null}
        </fieldset>
      ) : (
        <div className="flex flex-col gap-4 rounded-[var(--radius-mobile-card)] border border-hairline bg-bg p-4">
          <TextField
            label={t("step1.storeNameLabel")}
            value={newOutlet.storeName}
            onChange={(event) =>
              onNewOutletChange((prev) => ({ ...prev, storeName: event.target.value }))
            }
            placeholder={t("step1.storeNamePlaceholder")}
            required
          />

          <TextField
            label={t("step1.mallLabel")}
            value={newOutlet.mallName}
            onChange={(event) =>
              onNewOutletChange((prev) => ({ ...prev, mallName: event.target.value }))
            }
            placeholder={t("step1.mallPlaceholder")}
          />

          <div className="grid grid-cols-2 gap-3">
            <TextField
              label={t("step1.floorLabel")}
              value={newOutlet.floor}
              onChange={(event) =>
                onNewOutletChange((prev) => ({ ...prev, floor: event.target.value }))
              }
              placeholder={t("step1.floorPlaceholder")}
            />
            <TextField
              label={t("step1.unitLabel")}
              value={newOutlet.unitNo}
              onChange={(event) =>
                onNewOutletChange((prev) => ({ ...prev, unitNo: event.target.value }))
              }
              placeholder={t("step1.unitPlaceholder")}
            />
          </div>

          <TextField
            label={t("step1.mapsLinkLabel")}
            value={mapsInput}
            onChange={(event) => void applyMapsInput(event.target.value)}
            placeholder="https://maps.app.goo.gl/..."
            helperText={resolvingLink ? t("step1.resolvingLink") : undefined}
            error={mapsError}
          />

          {gpsFix ? (
            <Button
              type="button"
              variant="secondary"
              size="mobile"
              fullWidth
              icon={<LocateFixed className="size-5 shrink-0" aria-hidden="true" />}
              onClick={handleUseMyLocation}
            >
              {t("step1.useMyLocation")}
            </Button>
          ) : gpsState.status === "loading" ? (
            <Button
              type="button"
              variant="secondary"
              size="mobile"
              fullWidth
              disabled
              loading
              icon={<LocateFixed className="size-5 shrink-0" aria-hidden="true" />}
            >
              {t("step1.gpsUnavailable")}
            </Button>
          ) : (
            <div className="flex flex-col gap-2 rounded-[var(--radius-mobile-input)] border border-hairline bg-bg-grouped p-3">
              <p className="text-[13px] leading-[18px] text-ink-secondary">
                {gpsState.status === "denied"
                  ? t("step1.gpsDeniedHint")
                  : t("step1.gpsTimeoutHint")}
              </p>
              <Button
                type="button"
                variant="secondary"
                size="desktop"
                icon={<RefreshCw className="size-4 shrink-0" aria-hidden="true" />}
                onClick={gpsState.retry}
              >
                {t("step1.retryGps")}
              </Button>
            </div>
          )}

          {selectedCity ? (
            <>
              <Button
                type="button"
                variant="secondary"
                size="mobile"
                fullWidth
                aria-expanded={showMap}
                onClick={() => setShowMap(!showMap)}
              >
                {t(showMap ? "step1.closeMap" : "step1.pickMap")}
              </Button>
              {showMap ? (
                <LocationPicker
                  key={selectedCity.id}
                  initial={
                    hasValidCoordinates
                      ? { lat: parsedLat, lng: parsedLng }
                      : { lat: selectedCity.centerLat, lng: selectedCity.centerLng }
                  }
                  zoom={hasValidCoordinates ? 17 : selectedCity.defaultZoom}
                  onPick={({ lat, lng }) => {
                    ++resolveRequestIdRef.current;
                    setMapsInput("");
                    setMapsError(undefined);
                    setResolvingLink(false);
                    onNewOutletChange((prev) => ({
                      ...prev,
                      lat: lat.toFixed(6),
                      lng: lng.toFixed(6),
                      gmapsUrl: "",
                      locationSource: "agent_manual",
                    }));
                    setShowMap(false);
                  }}
                />
              ) : null}
            </>
          ) : null}
          {duplicate ? (
            <div className="flex flex-col gap-2 rounded-xl bg-bg-grouped p-3">
              <p role="status" className="text-sm text-ink">
                {t("step1.duplicate", {
                  name: [duplicate.storeName, duplicate.mallName, duplicate.floor, duplicate.unitNo]
                    .filter(Boolean)
                    .join(" · "),
                })}
              </p>
              <Button
                type="button"
                size="mobile"
                variant="secondary"
                onClick={() => {
                  setRemainingOnly(false);
                  setQuery(duplicate.storeName);
                  onSelectOutlet(duplicate.id);
                  onModeChange("existing");
                  setShowMap(false);
                }}
              >
                {t("step1.useExisting")}
              </Button>
            </div>
          ) : null}
          {outsideSelectedCity && selectedCity ? (
            <p role="alert" className="text-[13px] leading-[18px] text-danger">
              {t("step1.outsideCityError", {
                city: resolveLocalizedCityName(selectedCity, locale),
              })}
            </p>
          ) : null}

          {mapPreviewHref ? (
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
              <span className="text-ink-secondary">
                {parsedLat.toFixed(6)}, {parsedLng.toFixed(6)}
              </span>
              <a
                href={mapPreviewHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center gap-1.5 font-medium text-accent hover:underline"
              >
                <ExternalLink className="size-4 shrink-0" aria-hidden="true" />
                {t("step1.openInMaps")}
              </a>
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}
