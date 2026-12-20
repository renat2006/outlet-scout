"use client";

import { useTranslations } from "next-intl";
import { useEffect, useMemo, useRef, useState } from "react";
import type { AgentCityOption, MallOption, PlaceSearchCandidate } from "@/entities/geo";
import type { OutletListItem } from "@/entities/outlet";
import { formatDistanceCompact, haversineMeters } from "@/shared/lib";
import {
  Button,
  Check,
  LocateFixed,
  MapPin,
  Search,
  Segmented,
  Select,
  Store,
  TextField,
} from "@/shared/ui";
import type { GpsWarmupState } from "../lib/use-gps-warmup";
import type { DraftNewMall } from "../lib/visit-draft";
import { LocationPicker } from "./LocationPicker";

interface OutletStepProps {
  locale: string;
  cities: AgentCityOption[];
  selectedCityId: string;
  onCityChange: (cityId: string) => void;
  cityLoading: boolean;
  malls: MallOption[];
  outlets: OutletListItem[];
  venueType: "mall" | "street";
  onVenueTypeChange: (next: "mall" | "street") => void;
  selectedMallId: string;
  onSelectMallId: (mallId: string) => void;
  newMall: DraftNewMall | null;
  onSelectNewMall: (mall: DraftNewMall | null) => void;
  selectedOutletId: string;
  onSelectExistingOutlet: (outlet: OutletListItem | null) => void;
  storeName: string;
  onStoreNameChange: (name: string) => void;
  floor: string;
  onFloorChange: (floor: string) => void;
  unitNo: string;
  onUnitNoChange: (unitNo: string) => void;
  streetAddress: string;
  streetLat: string;
  streetLng: string;
  onPickStreetPlace: (place: {
    name?: string;
    address: string;
    lat: number;
    lng: number;
    osmId?: string;
  }) => void;
  gpsState: GpsWarmupState;
}

const DEFAULT_FLOOR_PRESETS = ["Lantai Dasar", "GF", "UG", "Lt. 1", "Lt. 2", "Lt. 3"] as const;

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
  malls,
  outlets,
  venueType,
  onVenueTypeChange,
  selectedMallId,
  onSelectMallId,
  newMall,
  onSelectNewMall,
  selectedOutletId,
  onSelectExistingOutlet,
  storeName,
  onStoreNameChange,
  floor,
  onFloorChange,
  unitNo,
  onUnitNoChange,
  streetAddress,
  streetLat,
  streetLng,
  onPickStreetPlace,
  gpsState,
}: OutletStepProps) {
  const t = useTranslations("visit.location");
  const [mallSearch, setMallSearch] = useState("");
  const [mallSearchResults, setMallSearchResults] = useState<PlaceSearchCandidate[]>([]);
  const [mallSearching, setMallSearching] = useState(false);
  const [changingMall, setChangingMall] = useState(false);

  const [streetSearch, setStreetSearch] = useState("");
  const [streetResults, setStreetResults] = useState<PlaceSearchCandidate[]>([]);
  const [streetSearching, setStreetSearching] = useState(false);
  const [showMap, setShowMap] = useState(false);
  const [reverseBusy, setReverseBusy] = useState(false);

  const gpsFix = gpsState.fix;
  const mallSearchReqRef = useRef(0);
  const streetSearchReqRef = useRef(0);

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

  const venueOptions = useMemo(
    () =>
      [
        { value: "mall", label: t("venueMall") },
        { value: "street", label: t("venueStreet") },
      ] as const,
    [t],
  );

  const activeDbMall = useMemo(
    () => malls.find((item) => item.id === selectedMallId) ?? null,
    [malls, selectedMallId],
  );

  const hasActiveMall = Boolean(activeDbMall || newMall);
  const showMallPicker = !hasActiveMall || changingMall;

  const sortedMalls = useMemo(() => {
    const q = mallSearch.trim().toLowerCase();
    const filtered = q
      ? malls.filter(
          (item) =>
            item.name.toLowerCase().includes(q) ||
            (item.address?.toLowerCase().includes(q) ?? false),
        )
      : malls;

    return filtered
      .map((mall) => ({
        mall,
        distanceM: gpsFix ? haversineMeters(gpsFix, mall) : null,
      }))
      .sort((a, b) => {
        if (
          a.distanceM !== null &&
          b.distanceM !== null &&
          Math.abs(a.distanceM - b.distanceM) > 50
        ) {
          return a.distanceM - b.distanceM;
        }
        return b.mall.outletCount - a.mall.outletCount || a.mall.name.localeCompare(b.mall.name);
      });
  }, [malls, mallSearch, gpsFix]);

  const nearbyAutoMall = useMemo(() => {
    if (!gpsFix) return null;
    let closest: { mall: MallOption; distanceM: number } | null = null;
    for (const mall of malls) {
      const dist = haversineMeters(gpsFix, mall);
      if (dist <= 280 && (!closest || dist < closest.distanceM)) {
        closest = { mall, distanceM: dist };
      }
    }
    return closest;
  }, [gpsFix, malls]);

  // Live external auto-search for Malls when typing 2+ characters.
  useEffect(() => {
    const q = mallSearch.trim();
    if (q.length < 2 || !selectedCityId) {
      setMallSearchResults([]);
      setMallSearching(false);
      return;
    }

    const reqId = ++mallSearchReqRef.current;
    setMallSearching(true);
    const timer = window.setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/geo/search?kind=mall&cityId=${encodeURIComponent(selectedCityId)}&q=${encodeURIComponent(q)}`,
        );
        if (reqId !== mallSearchReqRef.current) return;
        const data = (await res.json().catch(() => null)) as {
          places?: PlaceSearchCandidate[];
        } | null;
        const osmOnly = (data?.places ?? []).filter((item) => item.source === "osm");
        setMallSearchResults(osmOnly);
      } catch {
        if (reqId === mallSearchReqRef.current) setMallSearchResults([]);
      } finally {
        if (reqId === mallSearchReqRef.current) setMallSearching(false);
      }
    }, 280);

    return () => window.clearTimeout(timer);
  }, [mallSearch, selectedCityId]);

  // Live auto-search for Street stores & addresses when typing 2+ characters.
  useEffect(() => {
    const q = streetSearch.trim();
    if (q.length < 2 || !selectedCityId || venueType !== "street") {
      setStreetResults([]);
      setStreetSearching(false);
      return;
    }

    const reqId = ++streetSearchReqRef.current;
    setStreetSearching(true);
    const timer = window.setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/geo/search?kind=store&cityId=${encodeURIComponent(selectedCityId)}&q=${encodeURIComponent(q)}`,
        );
        if (reqId !== streetSearchReqRef.current) return;
        const data = (await res.json().catch(() => null)) as {
          places?: PlaceSearchCandidate[];
        } | null;
        setStreetResults(data?.places ?? []);
      } catch {
        if (reqId === streetSearchReqRef.current) setStreetResults([]);
      } finally {
        if (reqId === streetSearchReqRef.current) setStreetSearching(false);
      }
    }, 280);

    return () => window.clearTimeout(timer);
  }, [streetSearch, selectedCityId, venueType]);

  const outletsInActiveMall = useMemo(() => {
    if (!activeDbMall) return [];
    const mallLower = activeDbMall.name.trim().toLowerCase();
    return outlets.filter(
      (item) =>
        item.mallId === activeDbMall.id ||
        (item.mallName?.trim().toLowerCase() ?? "") === mallLower,
    );
  }, [activeDbMall, outlets]);

  const matchingMallOutlets = useMemo(() => {
    if (outletsInActiveMall.length === 0) return [];
    const q = storeName.trim().toLowerCase();
    const u = unitNo.trim().toLowerCase();
    if (!q && !u) return outletsInActiveMall.slice(0, 6);
    return outletsInActiveMall
      .filter(
        (item) =>
          (q && item.storeName.toLowerCase().includes(q)) ||
          (u && (item.unitNo?.toLowerCase().includes(u) ?? false)),
      )
      .slice(0, 6);
  }, [outletsInActiveMall, storeName, unitNo]);

  const floorSuggestions = useMemo(() => {
    const dynamicFloors = outletsInActiveMall
      .map((item) => item.floor?.trim())
      .filter((val): val is string => Boolean(val));
    return [...new Set([...dynamicFloors, ...DEFAULT_FLOOR_PRESETS])].slice(0, 6);
  }, [outletsInActiveMall]);

  const gpsInSelectedCity = useMemo(() => {
    if (!gpsFix || !selectedCity) return false;
    return (
      haversineMeters(gpsFix, {
        lat: selectedCity.centerLat,
        lng: selectedCity.centerLng,
      }) <= 45_000
    );
  }, [gpsFix, selectedCity]);

  const parsedStreetLat = streetLat.trim() === "" ? Number.NaN : Number(streetLat);
  const parsedStreetLng = streetLng.trim() === "" ? Number.NaN : Number(streetLng);
  const hasStreetCoords = Number.isFinite(parsedStreetLat) && Number.isFinite(parsedStreetLng);

  const handleReversePin = async (coords: { lat: number; lng: number }) => {
    setReverseBusy(true);
    onPickStreetPlace({
      address: streetAddress,
      lat: coords.lat,
      lng: coords.lng,
    });
    try {
      const res = await fetch(
        `/api/geo/reverse?lat=${coords.lat}&lng=${coords.lng}&cityId=${encodeURIComponent(selectedCityId)}`,
      );
      const data = (await res.json().catch(() => null)) as {
        placeName?: string | null;
        address?: string | null;
      } | null;
      onPickStreetPlace({
        name: !storeName.trim() && data?.placeName ? data.placeName : undefined,
        address: data?.address ?? `${coords.lat.toFixed(5)}, ${coords.lng.toFixed(5)}`,
        lat: coords.lat,
        lng: coords.lng,
      });
    } finally {
      setReverseBusy(false);
    }
  };

  return (
    <section className="flex flex-col gap-3.5 rounded-[var(--radius-mobile-card)] border border-hairline bg-bg p-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-[16px] leading-6 font-semibold text-ink">{t("heading")}</h2>
        {selectedOutletId ? (
          <span className="rounded-full bg-accent-soft px-2.5 py-1 text-xs font-medium text-accent">
            {t("linkedExistingBadge")}
          </span>
        ) : null}
      </div>

      {cities.length > 1 ? (
        <Select
          label={t("cityLabel")}
          value={selectedCityId}
          disabled={cityLoading}
          options={cityOptions}
          onChange={(event) => onCityChange(event.target.value)}
        />
      ) : null}

      {nearbyAutoMall && activeDbMall?.id !== nearbyAutoMall.mall.id ? (
        <button
          type="button"
          onClick={() => {
            onVenueTypeChange("mall");
            onSelectNewMall(null);
            onSelectMallId(nearbyAutoMall.mall.id);
            setChangingMall(false);
          }}
          className="flex min-h-[48px] w-full cursor-pointer items-center justify-between gap-2 rounded-xl border border-accent/35 bg-accent-soft px-3.5 py-2.5 text-left text-sm transition-colors hover:bg-accent-soft/80 focus-visible:outline-2 focus-visible:outline-accent"
        >
          <span className="flex min-w-0 items-center gap-2 font-medium text-accent">
            <LocateFixed className="size-4 shrink-0" aria-hidden="true" />
            <span className="truncate">
              {t("nearbyMallBanner", {
                name: nearbyAutoMall.mall.name,
                distance: formatDistanceCompact(nearbyAutoMall.distanceM, locale),
              })}
            </span>
          </span>
          <span className="shrink-0 text-xs font-semibold text-accent">{t("pickAction")}</span>
        </button>
      ) : null}

      <Segmented
        legend={t("venueLegend")}
        options={venueOptions}
        value={venueType}
        onChange={(next) => {
          onVenueTypeChange(next);
          onSelectExistingOutlet(null);
        }}
      />

      {venueType === "mall" ? (
        <div className="flex flex-col gap-3.5">
          {!showMallPicker && (activeDbMall || newMall) ? (
            <div className="flex items-center justify-between gap-3 rounded-xl border border-hairline bg-bg-grouped px-3.5 py-2.5">
              <div className="min-w-0">
                <p className="truncate text-[15px] leading-5 font-semibold text-ink">
                  {activeDbMall?.name ?? newMall?.name}
                </p>
                {(activeDbMall?.address ?? newMall?.address) ? (
                  <p className="truncate text-xs leading-4 text-ink-secondary">
                    {activeDbMall?.address ?? newMall?.address}
                  </p>
                ) : null}
              </div>
              <Button
                type="button"
                variant="secondary"
                size="desktop"
                onClick={() => {
                  setChangingMall(true);
                  setMallSearch("");
                }}
              >
                {t("changeMall")}
              </Button>
            </div>
          ) : (
            <div className="flex flex-col gap-2.5">
              <div className="relative">
                <TextField
                  label={t("mallSearchLabel")}
                  value={mallSearch}
                  onChange={(event) => setMallSearch(event.target.value)}
                  placeholder={t("mallSearchPlaceholder")}
                  helperText={mallSearching ? t("searchingHint") : undefined}
                  className="pl-10"
                />
                <Search
                  className="pointer-events-none absolute top-[38px] left-3.5 size-4 text-ink-secondary"
                  aria-hidden="true"
                />
              </div>

              <div className="flex max-h-56 flex-col divide-y divide-hairline overflow-y-auto rounded-xl border border-hairline bg-bg">
                {sortedMalls.map(({ mall, distanceM }) => (
                  <button
                    key={mall.id}
                    type="button"
                    onClick={() => {
                      onSelectNewMall(null);
                      onSelectMallId(mall.id);
                      onSelectExistingOutlet(null);
                      setChangingMall(false);
                      setMallSearch("");
                    }}
                    className="flex min-h-[52px] w-full cursor-pointer items-center justify-between gap-2 px-3.5 py-2.5 text-left transition-colors hover:bg-fill focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent"
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-[14px] leading-5 font-medium text-ink">
                        {mall.name}
                      </span>
                      {mall.address ? (
                        <span className="block truncate text-xs text-ink-secondary">
                          {mall.address}
                        </span>
                      ) : null}
                    </span>
                    <span className="shrink-0 text-xs font-medium text-ink-secondary">
                      {distanceM !== null && distanceM < 50_000
                        ? formatDistanceCompact(distanceM, locale)
                        : t("mallStoreCount", { count: mall.outletCount })}
                    </span>
                  </button>
                ))}

                {mallSearchResults.map((candidate) => (
                  <button
                    key={`${candidate.osmId ?? candidate.name}:${candidate.lat}:${candidate.lng}`}
                    type="button"
                    onClick={() => {
                      onSelectMallId("");
                      onSelectNewMall({
                        name: candidate.name,
                        address: candidate.address ?? "",
                        lat: String(candidate.lat),
                        lng: String(candidate.lng),
                        osmId: candidate.osmId,
                      });
                      onSelectExistingOutlet(null);
                      setChangingMall(false);
                      setMallSearch("");
                    }}
                    className="flex min-h-[52px] w-full cursor-pointer items-center justify-between gap-2 bg-bg-grouped/60 px-3.5 py-2.5 text-left transition-colors hover:bg-fill focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent"
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-[14px] leading-5 font-medium text-ink">
                        {candidate.name}
                      </span>
                      {candidate.address ? (
                        <span className="block truncate text-xs text-ink-secondary">
                          {candidate.address}
                        </span>
                      ) : null}
                    </span>
                    <span className="shrink-0 rounded-full bg-accent-soft px-2 py-0.5 text-[11px] font-medium text-accent">
                      {t("autoFoundBadge")}
                    </span>
                  </button>
                ))}

                {sortedMalls.length === 0 && mallSearchResults.length === 0 && !mallSearching ? (
                  <p className="px-3.5 py-3 text-xs text-ink-secondary">{t("mallSearchEmpty")}</p>
                ) : null}
              </div>
            </div>
          )}

          {hasActiveMall ? (
            <div className="flex flex-col gap-3">
              <div className="grid grid-cols-2 gap-2.5">
                <TextField
                  label={t("floorLabel")}
                  value={floor}
                  onChange={(event) => {
                    onFloorChange(event.target.value);
                    if (selectedOutletId) onSelectExistingOutlet(null);
                  }}
                  placeholder={t("floorPlaceholder")}
                  required
                />
                <TextField
                  label={t("unitLabel")}
                  value={unitNo}
                  onChange={(event) => {
                    onUnitNoChange(event.target.value);
                    if (selectedOutletId) onSelectExistingOutlet(null);
                  }}
                  placeholder={t("unitPlaceholder")}
                  required
                />
              </div>

              {floorSuggestions.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {floorSuggestions.map((preset) => {
                    const active = floor.trim().toLowerCase() === preset.toLowerCase();
                    return (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => {
                          onFloorChange(preset);
                          if (selectedOutletId) onSelectExistingOutlet(null);
                        }}
                        className={`inline-flex min-h-[44px] min-w-[48px] cursor-pointer items-center justify-center rounded-full border px-3 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-accent ${
                          active
                            ? "border-accent bg-accent-soft text-accent"
                            : "border-hairline bg-bg text-ink-secondary hover:bg-fill"
                        }`}
                      >
                        {preset}
                      </button>
                    );
                  })}
                </div>
              ) : null}

              <TextField
                label={t("storeNameLabel")}
                value={storeName}
                onChange={(event) => {
                  onStoreNameChange(event.target.value);
                  if (selectedOutletId) onSelectExistingOutlet(null);
                }}
                placeholder={t("storeNamePlaceholder")}
                required
              />

              {matchingMallOutlets.length > 0 ? (
                <div className="flex flex-col gap-1.5">
                  <p className="text-xs font-medium text-ink-secondary">{t("knownStoresInMall")}</p>
                  <div className="flex flex-col divide-y divide-hairline overflow-hidden rounded-xl border border-hairline bg-bg">
                    {matchingMallOutlets.map((outlet) => {
                      const active = selectedOutletId === outlet.id;
                      const meta = [outlet.floor, outlet.unitNo].filter(Boolean).join(" · ");
                      return (
                        <button
                          key={outlet.id}
                          type="button"
                          onClick={() => onSelectExistingOutlet(active ? null : outlet)}
                          className={`flex min-h-[48px] w-full cursor-pointer items-center justify-between gap-2 px-3.5 py-2 text-left transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent ${
                            active ? "bg-accent-soft" : "hover:bg-fill"
                          }`}
                        >
                          <span className="flex min-w-0 items-center gap-2.5">
                            <Store
                              className="size-4 shrink-0 text-ink-secondary"
                              aria-hidden="true"
                            />
                            <span className="min-w-0">
                              <span className="block truncate text-sm font-medium text-ink">
                                {outlet.storeName}
                              </span>
                              {meta ? (
                                <span className="block truncate text-xs text-ink-secondary">
                                  {meta}
                                </span>
                              ) : null}
                            </span>
                          </span>
                          {active ? (
                            <Check className="size-4 shrink-0 text-accent" aria-hidden="true" />
                          ) : (
                            <span className="shrink-0 text-xs text-ink-tertiary">
                              {outlet.visited ? t("visitedTag") : t("unvisitedTag")}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          <div className="relative">
            <TextField
              label={t("streetSearchLabel")}
              value={streetSearch}
              onChange={(event) => setStreetSearch(event.target.value)}
              placeholder={t("streetSearchPlaceholder")}
              helperText={streetSearching ? t("searchingHint") : undefined}
              className="pl-10"
            />
            <Search
              className="pointer-events-none absolute top-[38px] left-3.5 size-4 text-ink-secondary"
              aria-hidden="true"
            />
          </div>

          {streetResults.length > 0 ? (
            <div className="flex max-h-56 flex-col divide-y divide-hairline overflow-y-auto rounded-xl border border-hairline bg-bg">
              {streetResults.map((item) => (
                <button
                  key={`${item.existingId ?? item.osmId ?? item.name}:${item.lat}:${item.lng}`}
                  type="button"
                  onClick={() => {
                    if (item.source === "db_outlet" && item.existingId) {
                      const found = outlets.find((o) => o.id === item.existingId);
                      if (found) {
                        onSelectExistingOutlet(found);
                        setStreetSearch("");
                        setStreetResults([]);
                        return;
                      }
                    }
                    onSelectExistingOutlet(null);
                    onPickStreetPlace({
                      name: item.name,
                      address: item.address ?? "",
                      lat: item.lat,
                      lng: item.lng,
                      osmId: item.osmId,
                    });
                    setStreetSearch("");
                    setStreetResults([]);
                  }}
                  className="flex min-h-[52px] w-full cursor-pointer items-center justify-between gap-2 px-3.5 py-2.5 text-left transition-colors hover:bg-fill focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent"
                >
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium text-ink">{item.name}</span>
                    {item.address ? (
                      <span className="block truncate text-xs text-ink-secondary">
                        {item.address}
                      </span>
                    ) : null}
                  </span>
                  <span className="shrink-0 rounded-full bg-accent-soft px-2 py-0.5 text-[11px] font-medium text-accent">
                    {item.source === "db_outlet" ? t("fromCatalogBadge") : t("autoFoundBadge")}
                  </span>
                </button>
              ))}
            </div>
          ) : null}

          <TextField
            label={t("storeNameLabel")}
            value={storeName}
            onChange={(event) => {
              onStoreNameChange(event.target.value);
              if (selectedOutletId) onSelectExistingOutlet(null);
            }}
            placeholder={t("streetStorePlaceholder")}
            required
          />

          <div className="flex flex-wrap items-center gap-2">
            {gpsInSelectedCity && gpsFix ? (
              <Button
                type="button"
                variant="secondary"
                size="desktop"
                loading={reverseBusy}
                icon={<LocateFixed className="size-4 shrink-0" aria-hidden="true" />}
                onClick={() => void handleReversePin({ lat: gpsFix.lat, lng: gpsFix.lng })}
              >
                {t("detectByMyGps")}
              </Button>
            ) : null}

            {selectedCity ? (
              <Button
                type="button"
                variant="secondary"
                size="desktop"
                icon={<MapPin className="size-4 shrink-0" aria-hidden="true" />}
                aria-expanded={showMap}
                onClick={() => setShowMap((prev) => !prev)}
              >
                {showMap ? t("hideMap") : t("pickOnCityMap")}
              </Button>
            ) : null}
          </div>

          {showMap && selectedCity ? (
            <LocationPicker
              key={selectedCity.id}
              initial={
                hasStreetCoords
                  ? { lat: parsedStreetLat, lng: parsedStreetLng }
                  : { lat: selectedCity.centerLat, lng: selectedCity.centerLng }
              }
              zoom={hasStreetCoords ? 17 : selectedCity.defaultZoom}
              onPick={(coords) => {
                onSelectExistingOutlet(null);
                void handleReversePin(coords);
                setShowMap(false);
              }}
            />
          ) : null}

          {hasStreetCoords ? (
            <div className="flex items-center gap-2 rounded-xl border border-hairline bg-bg-grouped px-3.5 py-2.5 text-xs text-ink-secondary">
              <MapPin className="size-4 shrink-0 text-accent" aria-hidden="true" />
              <span className="truncate">
                {streetAddress || `${parsedStreetLat.toFixed(5)}, ${parsedStreetLng.toFixed(5)}`}
              </span>
            </div>
          ) : (
            <p className="text-xs text-ink-secondary">{t("streetLocationHint")}</p>
          )}
        </div>
      )}
    </section>
  );
}
