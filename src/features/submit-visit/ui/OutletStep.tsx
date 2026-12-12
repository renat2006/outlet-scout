"use client";

import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import type { AgentCityOption } from "@/entities/geo";
import type { OutletListItem } from "@/entities/outlet";
import { parseGoogleMapsCoordinates } from "@/shared/lib";
import { Button, ExternalLink, LocateFixed, Search, Select, TextField } from "@/shared/ui";
import { haversineMeters } from "../lib/haversine";
import type { GpsFix } from "../lib/use-gps-warmup";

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
  onNewOutletChange: (next: NewOutletDraft) => void;
  gpsFix: GpsFix | null;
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
  gpsFix,
}: OutletStepProps) {
  const t = useTranslations("visit");
  const [query, setQuery] = useState("");
  const [mapsInput, setMapsInput] = useState(newOutlet.gmapsUrl);
  const [mapsError, setMapsError] = useState<string | undefined>(undefined);
  const [resolvingLink, setResolvingLink] = useState(false);

  const cityOptions = useMemo(
    () =>
      cities.map((city) => ({
        value: city.id,
        label: resolveLocalizedCityName(city, locale),
      })),
    [cities, locale],
  );

  const sortedOutlets = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = q
      ? outlets.filter(
          (item) =>
            item.storeName.toLowerCase().includes(q) ||
            (item.mallName?.toLowerCase().includes(q) ?? false),
        )
      : outlets;

    return filtered
      .map((item) => ({
        outlet: item,
        distanceM: gpsFix ? haversineMeters(gpsFix, { lat: item.lat, lng: item.lng }) : null,
      }))
      .sort((a, b) => {
        if (a.distanceM !== null && b.distanceM !== null) return a.distanceM - b.distanceM;
        return a.outlet.storeName.localeCompare(b.outlet.storeName);
      });
  }, [outlets, query, gpsFix]);

  const formatDistance = (meters: number): string => {
    if (meters < 1000) return t("step1.distanceMeters", { meters });
    return t("step1.distanceKm", { km: (meters / 1000).toFixed(1) });
  };

  const applyMapsInput = async (rawValue: string) => {
    setMapsInput(rawValue);
    const trimmed = rawValue.trim();
    if (!trimmed) {
      setMapsError(undefined);
      return;
    }

    const local = parseGoogleMapsCoordinates(trimmed);
    if (local) {
      setMapsError(undefined);
      onNewOutletChange({
        ...newOutlet,
        lat: String(local.lat),
        lng: String(local.lng),
        gmapsUrl: trimmed.startsWith("http") ? trimmed : newOutlet.gmapsUrl,
        locationSource: "agent_gmaps",
      });
      return;
    }

    if (trimmed.startsWith("https://")) {
      setResolvingLink(true);
      setMapsError(undefined);
      try {
        const res = await fetch("/api/geo/resolve-maps-url", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ url: trimmed }),
        });
        const data = (await res.json().catch(() => null)) as
          | { ok: true; lat: number; lng: number }
          | { ok: false }
          | null;
        if (res.ok && data?.ok) {
          onNewOutletChange({
            ...newOutlet,
            lat: String(data.lat),
            lng: String(data.lng),
            gmapsUrl: trimmed,
            locationSource: "agent_gmaps",
          });
          setMapsError(undefined);
        } else {
          setMapsError(t("step1.mapsParseFailed"));
        }
      } catch {
        setMapsError(t("step1.mapsParseFailed"));
      } finally {
        setResolvingLink(false);
      }
    } else {
      setMapsError(t("step1.mapsParseFailed"));
    }
  };

  const handleUseMyLocation = () => {
    if (!gpsFix) return;
    setMapsError(undefined);
    onNewOutletChange({
      ...newOutlet,
      lat: gpsFix.lat.toFixed(6),
      lng: gpsFix.lng.toFixed(6),
      locationSource: "agent_gps",
    });
  };

  const parsedLat = newOutlet.lat.trim() === "" ? Number.NaN : Number(newOutlet.lat);
  const parsedLng = newOutlet.lng.trim() === "" ? Number.NaN : Number(newOutlet.lng);
  const mapPreviewHref =
    Number.isFinite(parsedLat) &&
    Number.isFinite(parsedLng) &&
    parsedLat >= -90 &&
    parsedLat <= 90 &&
    parsedLng >= -180 &&
    parsedLng <= 180
      ? `https://www.google.com/maps/@${parsedLat},${parsedLng},17z`
      : null;

  return (
    <div className="flex flex-col gap-5">
      {cities.length > 1 ? (
        <Select
          label={t("step1.cityLabel")}
          value={selectedCityId}
          disabled={cityLoading}
          options={cityOptions}
          onChange={(event) => onCityChange(event.target.value)}
        />
      ) : null}

      <fieldset className="flex flex-col gap-3 border-0 p-0">
        <legend className="mb-1 text-[13px] leading-[18px] font-medium text-ink-secondary">
          {t("step1.chooseOutlet")}
        </legend>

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

        <div className="flex flex-col divide-y divide-hairline overflow-hidden rounded-[var(--radius-mobile-card)] border border-hairline bg-bg">
          {sortedOutlets.map(({ outlet, distanceM }) => {
            const checked = mode === "existing" && selectedOutletId === outlet.id;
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

          <label
            className={`flex min-h-[56px] cursor-pointer items-center gap-3 px-4 py-3 transition-colors ${
              mode === "new" ? "bg-accent-soft" : "hover:bg-fill"
            }`}
          >
            <input
              type="radio"
              name="outlet-selection"
              value="__new__"
              checked={mode === "new"}
              onChange={() => onModeChange("new")}
              className="size-4 shrink-0 accent-accent"
            />
            <span className="text-[15px] leading-5 font-medium text-accent">
              {t("step1.addNewOutlet")}
            </span>
          </label>
        </div>
      </fieldset>

      {mode === "new" ? (
        <div className="flex flex-col gap-4 rounded-[var(--radius-mobile-card)] border border-hairline bg-bg p-4">
          <TextField
            label={t("step1.storeNameLabel")}
            value={newOutlet.storeName}
            onChange={(event) => onNewOutletChange({ ...newOutlet, storeName: event.target.value })}
            placeholder={t("step1.storeNamePlaceholder")}
            required
          />

          <TextField
            label={t("step1.mallLabel")}
            value={newOutlet.mallName}
            onChange={(event) => onNewOutletChange({ ...newOutlet, mallName: event.target.value })}
            placeholder={t("step1.mallPlaceholder")}
          />

          <div className="grid grid-cols-2 gap-3">
            <TextField
              label={t("step1.floorLabel")}
              value={newOutlet.floor}
              onChange={(event) => onNewOutletChange({ ...newOutlet, floor: event.target.value })}
            />
            <TextField
              label={t("step1.unitLabel")}
              value={newOutlet.unitNo}
              onChange={(event) => onNewOutletChange({ ...newOutlet, unitNo: event.target.value })}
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

          <Button
            type="button"
            variant="secondary"
            size="mobile"
            fullWidth
            disabled={!gpsFix}
            icon={<LocateFixed className="size-5 shrink-0" aria-hidden="true" />}
            onClick={handleUseMyLocation}
          >
            {gpsFix ? t("step1.useMyLocation") : t("step1.gpsUnavailable")}
          </Button>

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
      ) : null}
    </div>
  );
}
