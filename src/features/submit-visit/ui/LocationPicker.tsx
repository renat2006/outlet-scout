"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/shared/ui";

interface Position {
  lat: number;
  lng: number;
}

export function LocationPicker({
  initial,
  zoom,
  onPick,
}: {
  initial: Position;
  zoom: number;
  onPick: (point: Position) => void;
}) {
  const t = useTranslations("visit.step1");
  const container = useRef<HTMLDivElement>(null);
  const [start] = useState({ ...initial, zoom });
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [center, setCenter] = useState(initial);
  useEffect(() => {
    let disposed = false;
    let cleanup = () => {};
    const timeout = setTimeout(() => {
      if (!disposed) setFailed(true);
    }, 15000);
    async function mount() {
      const gl = await import("maplibre-gl");
      if (disposed || !container.current) return;
      gl.setWorkerUrl(`/vendor/maplibre-gl-worker.mjs?v=${gl.getVersion()}`);
      const map = new gl.Map({
        container: container.current,
        style: "https://tiles.openfreemap.org/styles/positron",
        center: [start.lng, start.lat],
        zoom: start.zoom,
        dragRotate: false,
        touchPitch: false,
        renderWorldCopies: false,
      });
      cleanup = () => map.remove();
      map.addControl(new gl.NavigationControl({ showCompass: false }), "top-right");
      map.on("error", () => {
        if (!map.isStyleLoaded()) setFailed(true);
      });
      map.on("click", ({ lngLat }) => map.jumpTo({ center: lngLat }));
      map.on("movestart", () => setReady(false));
      map.on("moveend", () => {
        const { lat, lng } = map.getCenter();
        setCenter({ lat, lng });
        setReady(map.isStyleLoaded() === true);
      });
      map.on("idle", () => {
        clearTimeout(timeout);
        setFailed(false);
        setReady(true);
      });
    }
    void mount().catch(() => {
      if (!disposed) setFailed(true);
    });
    return () => {
      disposed = true;
      clearTimeout(timeout);
      cleanup();
    };
  }, [start]);
  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm text-ink-secondary" role="status">
        {failed ? t("mapFailed") : t("mapHint")}
      </p>
      <div className="relative overflow-hidden rounded-[var(--radius-mobile-card)] border border-hairline">
        <div ref={container} className="h-[270px] w-full" />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-1/2 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-white bg-accent shadow-md ring-1 ring-ink"
        />
      </div>
      <Button
        type="button"
        size="mobile"
        fullWidth
        disabled={!ready || failed}
        onClick={() => onPick(center)}
      >
        {t("confirmPin")}
      </Button>
    </div>
  );
}
