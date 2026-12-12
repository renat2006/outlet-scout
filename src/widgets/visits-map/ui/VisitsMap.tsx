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
  selectedId?: string;
  center: VisitMapCenter;
  basePath: string;
  baseQuery: string;
}

const MAP_STYLE_URL = "https://tiles.openfreemap.org/styles/positron";
const POSITRON_BOLD_FONT = ["Noto Sans Bold"];
const SOURCE_ID = "visits";
const CLUSTER_LAYER_ID = "visit-clusters";
const CLUSTER_COUNT_LAYER_ID = "visit-cluster-count";
const POINT_LAYER_ID = "visit-points";
const POINT_COUNT_LAYER_ID = "visit-point-multi-count";
const COLOR_NEW = "#2453ff";
const COLOR_VERIFIED = "#15803d";
const COLOR_FLAGGED = "#c2410c";
const LOAD_WATCHDOG_MS = 20_000;

type MapLoadState = "loading" | "ready" | "failed";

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
  return Array.from(byOutlet.values());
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
          className="flex h-[60vh] w-full items-center justify-center rounded-[var(--radius-desktop-card)] border border-hairline bg-bg p-6 text-center text-sm text-ink-secondary lg:sticky lg:top-6 lg:h-[calc(100dvh-220px)] lg:min-h-[420px]"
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
}

function VisitsMapCanvas({
  points,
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

  const markers = useMemo(() => aggregateOutletPoints(points, selectedId), [points, selectedId]);

  const markersRef = useRef(markers);
  const selectedIdRef = useRef(selectedId);
  const navRef = useRef({ basePath, baseQuery });

  const [mapState, setMapState] = useState<MapLoadState>("loading");
  const [initFailed, setInitFailed] = useState(false);

  markersRef.current = markers;
  selectedIdRef.current = selectedId;
  navRef.current = { basePath, baseQuery };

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
          center: [initialLng, initialLat],
          zoom: initialZoom,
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
            }
          });
          resizeObserver.observe(containerRef.current);
        }

        map.on("load", () => {
          if (cancelled) return;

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
              "circle-color": COLOR_NEW,
              "circle-radius": ["step", ["get", "point_count"], 18, 10, 22, 50, 28],
              "circle-stroke-width": 2,
              "circle-stroke-color": "#ffffff",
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
                map.easeTo({ center: [lng, lat], zoom });
              })
              .catch(() => undefined);
          });

          map.on("click", POINT_LAYER_ID, (event) => {
            const feature = event.features?.[0];
            const id = feature?.properties?.id;
            if (typeof id !== "string" || id.length === 0) return;
            const href = buildVisitHref(navRef.current.basePath, navRef.current.baseQuery, id);
            router.push(href, { scroll: false });
          });

          for (const layerId of [CLUSTER_LAYER_ID, POINT_LAYER_ID]) {
            map.on("mouseenter", layerId, () => {
              map.getCanvas().style.cursor = "pointer";
            });
            map.on("mouseleave", layerId, () => {
              map.getCanvas().style.cursor = "";
            });
          }

          const currentMarkers = markersRef.current;
          if (currentMarkers.length > 1) {
            const bounds = new maplibregl.LngLatBounds();
            for (const marker of currentMarkers) {
              bounds.extend([marker.lng, marker.lat]);
            }
            if (!bounds.isEmpty()) {
              map.fitBounds(bounds, { padding: 48, maxZoom: 15, duration: 0 });
            }
          } else if (currentMarkers.length === 1) {
            const [only] = currentMarkers;
            if (only) {
              map.jumpTo({ center: [only.lng, only.lat], zoom: 14 });
            }
          }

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
      if (watchdogTimer !== null) {
        window.clearTimeout(watchdogTimer);
      }
      resizeObserver?.disconnect();
      mapRef.current = null;
      mapInstance?.remove();
    };
  }, [initialLat, initialLng, initialZoom, router]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !loadedRef.current) return;

    const source = map.getSource(SOURCE_ID) as GeoJSONSource | undefined;
    if (!source) return;
    source.setData(toFeatureCollection(markers));

    if (markers.length > 1) {
      void import("maplibre-gl").then((maplibregl) => {
        if (mapRef.current !== map) return;
        const bounds = new maplibregl.LngLatBounds();
        for (const marker of markers) {
          bounds.extend([marker.lng, marker.lat]);
        }
        if (!bounds.isEmpty()) {
          map.fitBounds(bounds, { padding: 48, maxZoom: 15, duration: 300 });
        }
      });
    } else if (markers.length === 1) {
      const [only] = markers;
      if (only) {
        map.easeTo({ center: [only.lng, only.lat], zoom: Math.max(map.getZoom(), 14) });
      }
    }
  }, [markers]);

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
      className="relative h-[60vh] w-full overflow-hidden rounded-[var(--radius-desktop-card)] border border-hairline bg-bg lg:sticky lg:top-6 lg:h-[calc(100dvh-220px)] lg:min-h-[420px]"
    >
      {initFailed ? (
        <div className="flex size-full items-center justify-center p-6 text-center text-sm text-ink-secondary">
          <p>{fallbackText}</p>
        </div>
      ) : (
        <>
          <div ref={containerRef} className="size-full" />
          <div className="pointer-events-none absolute bottom-3 left-3 flex flex-wrap items-center gap-2.5 rounded-[var(--radius-desktop-control)] border border-hairline bg-bg/95 px-2.5 py-1.5 text-[11px] font-medium text-ink shadow-xs">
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
  };

  return (
    <MapErrorBoundary label={label} fallbackText={fallbackText}>
      <VisitsMapCanvas {...props} label={label} fallbackText={fallbackText} legend={legend} />
    </MapErrorBoundary>
  );
}
