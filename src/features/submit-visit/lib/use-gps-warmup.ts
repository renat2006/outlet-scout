"use client";

import { useEffect, useState } from "react";

export interface GpsFix {
  lat: number;
  lng: number;
  accuracyM: number;
  capturedAt: string;
}

const WARMUP_DURATION_MS = 8000;

export function useGpsWarmup(): GpsFix | null {
  const [fix, setFix] = useState<GpsFix | null>(null);

  useEffect(() => {
    if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
      return;
    }

    let bestAccuracy = Number.POSITIVE_INFINITY;
    let active = true;

    const watchId = navigator.geolocation.watchPosition(
      (position) => {
        if (!active) return;
        const accuracy = position.coords.accuracy;
        if (accuracy <= bestAccuracy) {
          bestAccuracy = accuracy;
          setFix({
            lat: position.coords.latitude,
            lng: position.coords.longitude,
            accuracyM: Math.round(accuracy),
            capturedAt: new Date(position.timestamp || Date.now()).toISOString(),
          });
        }
      },
      () => {
        // Geolocation is non-blocking; failures silently leave GPS absent.
      },
      {
        enableHighAccuracy: true,
        maximumAge: 10_000,
        timeout: 15_000,
      },
    );

    const timer = window.setTimeout(() => {
      navigator.geolocation.clearWatch(watchId);
    }, WARMUP_DURATION_MS);

    return () => {
      active = false;
      window.clearTimeout(timer);
      navigator.geolocation.clearWatch(watchId);
    };
  }, []);

  return fix;
}
