"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import type { GeoJSONSource, Map as MapLibreMap } from "maplibre-gl";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import {
  Component,
  type ErrorInfo,
  type ReactNode,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { ReviewStatus } from "@/entities/visit";

interface VisitMapPoint {
  id: string;
  outletId: string;
  lat: number;
  lng: number;
  label: string;
  reviewStatus: ReviewStatus;
}

interface UnvisitedOutletPoint {
  outletId: string;
  lat: number;
  lng: number;
  label: string;
  subtitle?: string | null;
}

interface OutletMarkerPoint {
  visitId: string;
  outletId: string;
  lat: number;
  lng: number;
  label: string;
  reviewStatus: ReviewStatus;
  visitCount: number;
}

interface VisitMapCenter {
  lat: number;
  lng: number;
  zoom: number;
}

interface VisitsMapProps {
  points: VisitMapPoint[];
  unvisitedOutlets?: UnvisitedOutletPoint[];
  selectedId?: string;
  center: VisitMapCenter;
  basePath: string;
  baseQuery: string;
}

const MAP_STYLE_URL = "https://tiles.openfreemap.org/styles/positron";
const POSITRON_BOLD_FONT = ["Noto Sans Bold"];
const SOURCE_ID = "visits";
const UNVISITED_SOURCE_ID = "unvisited-outlets";
const UNVISITED_LAYER_ID = "unvisited-outlet-points";
const CLUSTER_LAYER_ID = "visit-clusters";
const CLUSTER_COUNT_LAYER_ID = "visit-cluster-count";
const POINT_LAYER_ID = "visit-points";
const POINT_HIT_LAYER_ID = "visit-points-hit";
const POINT_COUNT_LAYER_ID = "visit-point-multi-count";
const COLOR_CLUSTER = "#1e293b";
const COLOR_UNVISITED = "#64748b";
const COLOR_NEW = "#2453ff";
const COLOR_VERIFIED = "#15803d";
const COLOR_FLAGGED = "#c2410c";
const LOAD_WATCHDOG_MS = 20_000;

type MapLoadState = "loading" | "ready" | "failed";

function spreadCoLocatedMarkers(items: OutletMarkerPoint[]): OutletMarkerPoint[] {
  const groups = new Map<string, OutletMarkerPoint[]>();
  for (const item of items) {
    // Group markers within ~11m (4 decimal places) sharing a Mall building coordinate.
    const bucketKey = `${item.lat.toFixed(4)}:${item.lng.toFixed(4)}`;
    const bucket = groups.get(bucketKey) ?? [];
    bucket.push(item);
    groups.set(bucketKey, bucket);
  }

  const spread: OutletMarkerPoint[] = [];
  for (const bucket of groups.values()) {
    if (bucket.length === 1) {
      if (bucket[0]) spread.push(bucket[0]);
      continue;
    }
    const sorted = [...bucket].sort((a, b) => a.outletId.localeCompare(b.outletId));
    const radiusDeg = 0.00018 + Math.min(0.00022, sorted.length * 0.000012);
    sorted.forEach((marker, idx) => {
      const angle = (2 * Math.PI * idx) / sorted.length;
      spread.push({
        ...marker,
        lat: marker.lat + Math.sin(angle) * radiusDeg,
        lng: marker.lng + Math.cos(angle) * radiusDeg,
      });
    });
  }
  return spread;
}

function aggregateOutletPoints(points: VisitMapPoint[], selectedId?: string): OutletMarkerPoint[] {
  const byOutlet = new Map<string, OutletMarkerPoint>();
  for (const point of points) {
    if (!Number.isFinite(point.lat) || !Number.isFinite(point.lng)) continue;
    const key = point.outletId || point.id;
    const existing = byOutlet.get(key);
    if (!existing) {
      byOutlet.set(key, {
        visitId: point.id,
        outletId: key,
        lat: point.lat,
        lng: point.lng,
        label: point.label,
        reviewStatus: point.reviewStatus,
        visitCount: 1,
      });
      continue;
    }

    existing.visitCount += 1;
    // Visits arrive newest-first, so existing.visitId is already the latest visit.
    // Only override if the user explicitly selected an older historical visit at this store.
    if (selectedId && point.id === selectedId) {
      existing.visitId = point.id;
      existing.reviewStatus = point.reviewStatus;
    }
  }
  return spreadCoLocatedMarkers(Array.from(byOutlet.values()));
}

function toFeatureCollection(markers: OutletMarkerPoint[]) {
  return {
    type: "FeatureCollection" as const,
    features: markers.map((marker) => ({
      type: "Feature" as const,
      geometry: {
        type: "Point" as const,
        coordinates: [marker.lng, marker.lat] as [number, number],
      },
      properties: {
        id: marker.visitId,
        outletId: marker.outletId,
        label: marker.label,
        reviewStatus: marker.reviewStatus,
        visitCount: marker.visitCount,
      },
    })),
  };
}

function toUnvisitedFeatureCollection(outlets: UnvisitedOutletPoint[]) {
  return {
    type: "FeatureCollection" as const,
    features: outlets
      .filter((item) => Number.isFinite(item.lat) && Number.isFinite(item.lng))
      .map((item) => ({
        type: "Feature" as const,
        geometry: {
          type: "Point" as const,
          coordinates: [item.lng, item.lat] as [number, number],
        },
        properties: {
          outletId: item.outletId,
          label: item.label,
          subtitle: item.subtitle ?? "",
        },
      })),
  };
}

function buildVisitHref(basePath: string, baseQuery: string, visitId: string): string {
  const params = new URLSearchParams(baseQuery);
  params.set("visit", visitId);
  return `${basePath}?${params.toString()}`;
}

interface BoundaryProps {
  fallbackText: string;
  label: string;
  children: ReactNode;
}

interface BoundaryState {
  hasError: boolean;
}

class MapErrorBoundary extends Component<BoundaryProps, BoundaryState> {
  state: BoundaryState = { hasError: false };

  static getDerivedStateFromError(): BoundaryState {
    return { hasError: true };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo) {
    // Error boundary isolates WebGL/map crashes so list and drawer stay usable.
  }

  render() {
    if (this.state.hasError) {
      return (
        <section
          data-testid="visits-map"
          data-map-state="failed"
          aria-label={this.props.label}
          className="flex size-full items-center justify-center rounded-[var(--radius-desktop-card)] border border-hairline bg-bg p-6 text-center text-sm text-ink-secondary"
        >
          <p>{this.props.fallbackText}</p>
        </section>
      );
    }

    return this.props.children;
  }
}

interface LegendLabels {
  newLabel: string;
  verifiedLabel: string;
  flaggedLabel: string;
  unvisitedLabel: string;
}

function VisitsMapCanvas({
  points,
  unvisitedOutlets = [],
  selectedId,
  center,
  basePath,
  baseQuery,
  label,
  fallbackText,
  legend,
}: VisitsMapProps & { label: string; fallbackText: string; legend: LegendLabels }) {
  const router = useRouter();
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const loadedRef = useRef(false);
  const prevBoundsKeyRef = useRef<string | null>(null);

  const markers = useMemo(() => aggregateOutletPoints(points, selectedId), [points, selectedId]);
  const validUnvisited = useMemo(
    () => unvisitedOutlets.filter((u) => Number.isFinite(u.lat) && Number.isFinite(u.lng)),
    [unvisitedOutlets],
  );

  // Stable geographic fingerprint independent of selectedId and reviewStatus,
  // so clicking a marker or updating review status never triggers fitBounds zoom-out.
  const boundsKey = useMemo(() => {
    const visitedCoords = aggregateOutletPoints(points)
      .map((m) => `v:${m.outletId}:${m.lat.toFixed(5)}:${m.lng.toFixed(5)}`)
      .sort()
      .join("|");
    const unvisitedCoords = validUnvisited
      .map((u) => `u:${u.outletId}:${u.lat.toFixed(5)}:${u.lng.toFixed(5)}`)
      .sort()
      .join("|");
    return `${visitedCoords}||${unvisitedCoords}`;
  }, [points, validUnvisited]);

  const markersRef = useRef(markers);
  const unvisitedRef = useRef(validUnvisited);
  const boundsKeyRef = useRef(boundsKey);
  const selectedIdRef = useRef(selectedId);
  const navRef = useRef({ basePath, baseQuery });

  const [mapState, setMapState] = useState<MapLoadState>("loading");
  const [initFailed, setInitFailed] = useState(false);

  markersRef.current = markers;
  unvisitedRef.current = validUnvisited;
  boundsKeyRef.current = boundsKey;
  selectedIdRef.current = selectedId;
  navRef.current = { basePath, baseQuery };

  const fitRef = useRef<((duration: number) => void) | null>(null);
  const autoFit = useRef(true);
  const initialLat = Number.isFinite(center.lat) ? center.lat : -6.2088;
  const initialLng = Number.isFinite(center.lng) ? center.lng : 106.8456;
  const initialZoom = Number.isFinite(center.zoom) ? center.zoom : 11;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let cancelled = false;
    let mapInstance: MapLibreMap | null = null;
    let resizeObserver: ResizeObserver | null = null;
    let watchdogTimer: number | null = null;

    const init = async () => {
      try {
        const maplibregl = await import("maplibre-gl");
        if (cancelled || !containerRef.current) return;

        // Bundlers rewrite import.meta.url, so maplibre-gl v6 cannot auto-locate its worker file.
        maplibregl.setWorkerUrl(`/vendor/maplibre-gl-worker.mjs?v=${maplibregl.getVersion()}`);

        const map = new maplibregl.Map({
          container: containerRef.current,
          style: MAP_STYLE_URL,
          attributionControl: { compact: true },
          center: [initialLng, initialLat],
          zoom: initialZoom,
        });
        const fitResults = (duration: number) => {
          const { clientWidth, clientHeight } = container;
          if (!clientWidth || !clientHeight) return;
          const inset = Math.min(64, Math.floor(Math.min(clientWidth, clientHeight) / 4));
          const allCoords = [
            ...markersRef.current.map((m) => [m.lng, m.lat] as [number, number]),
            ...unvisitedRef.current.map((u) => [u.lng, u.lat] as [number, number]),
          ];

          if (allCoords.length > 1) {
            const bounds = new maplibregl.LngLatBounds();
            for (const coord of allCoords) {
              bounds.extend(coord);
            }
            if (!bounds.isEmpty()) {
              map.fitBounds(bounds, {
                padding: { top: inset, right: inset, left: inset, bottom: inset + 16 },
                maxZoom: 15,
                duration,
              });
            }
          } else if (allCoords.length === 1) {
            const [only] = allCoords;
            if (only) {
              map.jumpTo({ center: only, zoom: 14 });
            }
          }
        };
        fitRef.current = fitResults;
        autoFit.current = true;
        map.on("movestart", (event) => {
          if (event.originalEvent) autoFit.current = false;
        });
        mapInstance = map;
        mapRef.current = map;

        watchdogTimer = window.setTimeout(() => {
          if (!cancelled && !loadedRef.current) {
            setMapState("failed");
          }
        }, LOAD_WATCHDOG_MS);

        map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");

        if (typeof ResizeObserver !== "undefined") {
          resizeObserver = new ResizeObserver(() => {
            if (
              containerRef.current &&
              containerRef.current.offsetWidth > 0 &&
              containerRef.current.offsetHeight > 0
            ) {
              map.resize();
              if (loadedRef.current && autoFit.current) fitResults(0);
            }
          });
          resizeObserver.observe(containerRef.current);
        }

        map.on("load", () => {
          if (cancelled) return;

          map.addSource(UNVISITED_SOURCE_ID, {
            type: "geojson",
            data: toUnvisitedFeatureCollection(unvisitedRef.current),
          });

          map.addLayer({
            id: UNVISITED_LAYER_ID,
            type: "circle",
            source: UNVISITED_SOURCE_ID,
            paint: {
              "circle-color": "#ffffff",
              "circle-radius": 7,
              "circle-stroke-width": 2.5,
              "circle-stroke-color": COLOR_UNVISITED,
            },
          });

          map.addSource(SOURCE_ID, {
            type: "geojson",
            data: toFeatureCollection(markersRef.current),
            cluster: true,
            clusterRadius: 40,
            clusterMaxZoom: 15,
          });

          map.addLayer({
            id: CLUSTER_LAYER_ID,
            type: "circle",
            source: SOURCE_ID,
            filter: ["has", "point_count"],
            paint: {
              "circle-color": COLOR_CLUSTER,
              "circle-radius": ["step", ["get", "point_count"], 18, 10, 22, 50, 28],
              "circle-stroke-width": 3,
              "circle-stroke-color": "rgba(30, 41, 59, 0.22)",
            },
          });

          map.addLayer({
            id: CLUSTER_COUNT_LAYER_ID,
            type: "symbol",
            source: SOURCE_ID,
            filter: ["has", "point_count"],
            layout: {
              "text-field": "{point_count_abbreviated}",
              "text-font": POSITRON_BOLD_FONT,
              "text-size": 12,
            },
            paint: {
              "text-color": "#ffffff",
            },
          });

          map.addLayer({
            id: POINT_LAYER_ID,
            type: "circle",
            source: SOURCE_ID,
            filter: ["!", ["has", "point_count"]],
            paint: {
              "circle-color": [
                "match",
                ["get", "reviewStatus"],
                "verified",
                COLOR_VERIFIED,
                "flagged",
                COLOR_FLAGGED,
                COLOR_NEW,
              ],
              "circle-radius": [
                "case",
                ["==", ["get", "id"], selectedIdRef.current ?? ""],
                13,
                [">", ["get", "visitCount"], 1],
                11,
                8,
              ],
              "circle-stroke-width": [
                "case",
                ["==", ["get", "id"], selectedIdRef.current ?? ""],
                3,
                2,
              ],
              "circle-stroke-color": "#ffffff",
            },
          });

          // 32x32px invisible touch hit area so 8px store pins are effortless to tap on mobile.
          map.addLayer({
            id: POINT_HIT_LAYER_ID,
            type: "circle",
            source: SOURCE_ID,
            filter: ["!", ["has", "point_count"]],
            paint: {
              "circle-color": "#000000",
              "circle-radius": 16,
              "circle-opacity": 0,
            },
          });

          map.addLayer({
            id: POINT_COUNT_LAYER_ID,
            type: "symbol",
            source: SOURCE_ID,
            filter: ["all", ["!", ["has", "point_count"]], [">", ["get", "visitCount"], 1]],
            layout: {
              "text-field": ["to-string", ["get", "visitCount"]],
              "text-font": POSITRON_BOLD_FONT,
              "text-size": 10,
            },
            paint: {
              "text-color": "#ffffff",
            },
          });

          map.on("click", CLUSTER_LAYER_ID, (event) => {
            const feature = event.features?.[0];
            if (feature?.geometry.type !== "Point") return;
            const clusterId = Number(feature.properties?.cluster_id);
            const source = map.getSource(SOURCE_ID) as GeoJSONSource | undefined;
            if (!source || !Number.isFinite(clusterId)) return;
            const [lng, lat] = feature.geometry.coordinates;
            void source
              .getClusterExpansionZoom(clusterId)
              .then((zoom) => {
                autoFit.current = false;
                map.easeTo({ center: [lng, lat], zoom });
              })
              .catch(() => undefined);
          });

          const openPointVisit = (id: unknown) => {
            if (typeof id !== "string" || id.length === 0) return;
            const href = buildVisitHref(navRef.current.basePath, navRef.current.baseQuery, id);
            router.push(href, { scroll: false });
          };

          map.on("click", POINT_HIT_LAYER_ID, (event) => {
            openPointVisit(event.features?.[0]?.properties?.id);
          });

          for (const layerId of [CLUSTER_LAYER_ID, POINT_HIT_LAYER_ID]) {
            map.on("mouseenter", layerId, () => {
              map.getCanvas().style.cursor = "pointer";
            });
            map.on("mouseleave", layerId, () => {
              map.getCanvas().style.cursor = "";
            });
          }

          prevBoundsKeyRef.current = boundsKeyRef.current;
          fitResults(0);
          if (watchdogTimer !== null) {
            window.clearTimeout(watchdogTimer);
            watchdogTimer = null;
          }
          loadedRef.current = true;
          setMapState("ready");
        });
      } catch {
        if (!cancelled) {
          setInitFailed(true);
          setMapState("failed");
        }
      }
    };

    void init();

    return () => {
      cancelled = true;
      loadedRef.current = false;
      prevBoundsKeyRef.current = null;
      if (watchdogTimer !== null) {
        window.clearTimeout(watchdogTimer);
      }
      fitRef.current = null;
      resizeObserver?.disconnect();
      mapRef.current = null;
      mapInstance?.remove();
    };
  }, [initialLat, initialLng, initialZoom, router]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !loadedRef.current) return;

    const source = map.getSource(SOURCE_ID) as GeoJSONSource | undefined;
    source?.setData(toFeatureCollection(markers));

    const unvisitedSource = map.getSource(UNVISITED_SOURCE_ID) as GeoJSONSource | undefined;
    unvisitedSource?.setData(toUnvisitedFeatureCollection(validUnvisited));
  }, [markers, validUnvisited]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !loadedRef.current) return;
    if (prevBoundsKeyRef.current === boundsKey) return;
    prevBoundsKeyRef.current = boundsKey;

    autoFit.current = true;
    fitRef.current?.(300);
  }, [boundsKey]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !loadedRef.current) return;

    if (map.getLayer(POINT_LAYER_ID)) {
      map.setPaintProperty(POINT_LAYER_ID, "circle-radius", [
        "case",
        ["==", ["get", "id"], selectedId ?? ""],
        13,
        [">", ["get", "visitCount"], 1],
        11,
        8,
      ]);
      map.setPaintProperty(POINT_LAYER_ID, "circle-stroke-width", [
        "case",
        ["==", ["get", "id"], selectedId ?? ""],
        3,
        2,
      ]);
    }

    if (selectedId) {
      const target = markers.find((marker) => marker.visitId === selectedId);
      if (target) {
        autoFit.current = false;
        map.flyTo({
          center: [target.lng, target.lat],
          zoom: Math.max(map.getZoom(), 14),
          duration: 400,
        });
      }
    }
  }, [selectedId, markers]);

  return (
    <section
      data-testid="visits-map"
      data-map-state={mapState}
      aria-label={label}
      className="relative size-full overflow-hidden rounded-[var(--radius-desktop-card)] border border-hairline bg-bg"
    >
      {initFailed ? (
        <div className="flex size-full items-center justify-center p-6 text-center text-sm text-ink-secondary">
          <p>{fallbackText}</p>
        </div>
      ) : (
        <>
          <div ref={containerRef} className="size-full" />
          <div className="pointer-events-none absolute top-3 left-3 mr-14 flex flex-wrap items-center gap-x-2.5 gap-y-1 rounded-[var(--radius-desktop-control)] border border-hairline bg-bg/95 px-2.5 py-1.5 text-[11px] font-medium text-ink shadow-xs sm:top-auto sm:bottom-10 sm:mr-12">
            <span className="inline-flex items-center gap-1.5">
              <span
                className="size-2.5 rounded-full"
                style={{ backgroundColor: COLOR_NEW }}
                aria-hidden="true"
              />
              {legend.newLabel}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                className="size-2.5 rounded-full"
                style={{ backgroundColor: COLOR_VERIFIED }}
                aria-hidden="true"
              />
              {legend.verifiedLabel}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                className="size-2.5 rounded-full"
                style={{ backgroundColor: COLOR_FLAGGED }}
                aria-hidden="true"
              />
              {legend.flaggedLabel}
            </span>
            {validUnvisited.length > 0 ? (
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="size-2.5 rounded-full border-2 bg-white"
                  style={{ borderColor: COLOR_UNVISITED }}
                  aria-hidden="true"
                />
                {legend.unvisitedLabel}
              </span>
            ) : null}
          </div>
          {mapState === "failed" ? (
            <div className="pointer-events-none absolute inset-x-4 bottom-12 rounded-[var(--radius-desktop-control)] border border-hairline bg-bg/95 px-3 py-2 text-center text-xs text-ink-secondary shadow-xs">
              {fallbackText}
            </div>
          ) : null}
        </>
      )}
    </section>
  );
}

export function VisitsMap(props: VisitsMapProps) {
  const t = useTranslations("admin.visits");
  const label = t("mapLabel");
  const fallbackText = t("mapUnavailable");
  const legend: LegendLabels = {
    newLabel: t("review.new"),
    verifiedLabel: t("review.verified"),
    flaggedLabel: t("review.flagged"),
    unvisitedLabel: t("mapUnvisited"),
  };

  return (
    <MapErrorBoundary label={label} fallbackText={fallbackText}>
      <VisitsMapCanvas {...props} label={label} fallbackText={fallbackText} legend={legend} />
    </MapErrorBoundary>
  );
}
