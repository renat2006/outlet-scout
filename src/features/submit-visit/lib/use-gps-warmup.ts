"use client";

import { useCallback, useEffect, useState } from "react";

interface GpsFix {
  lat: number;
  lng: number;
  accuracyM: number;
  capturedAt: string;
}

type GpsWarmupStatus = "loading" | "ready" | "denied" | "unavailable";

export interface GpsWarmupState {
  fix: GpsFix | null;
  status: GpsWarmupStatus;
  retry: () => void;
}

const WARMUP_DURATION_MS = 8000;

export function useGpsWarmup(): GpsWarmupState {
  const [fix, setFix] = useState<GpsFix | null>(null);
  const [status, setStatus] = useState<GpsWarmupStatus>("loading");
  const [attempt, setAttempt] = useState(0);

  const retry = useCallback(() => {
    setStatus("loading");
    setAttempt((prev) => prev + 1);
  }, []);

  useEffect(() => {
    void attempt;
    if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
      setStatus("unavailable");
      return;
    }

    let bestAccuracy = Number.POSITIVE_INFINITY;
    let hasFix = false;
    let active = true;

    const watchId = navigator.geolocation.watchPosition(
      (position) => {
        if (!active) return;
        hasFix = true;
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
        setStatus("ready");
      },
      (error) => {
        if (!active) return;
        // GeolocationPositionError.PERMISSION_DENIED === 1
        if (error.code === 1) {
          setStatus("denied");
          navigator.geolocation.clearWatch(watchId);
        } else if (!hasFix) {
          setStatus("unavailable");
        }
      },
      {
        enableHighAccuracy: true,
        maximumAge: 10_000,
        timeout: 8_000,
      },
    );

    const timer = window.setTimeout(() => {
      navigator.geolocation.clearWatch(watchId);
      if (active && !hasFix) {
        setStatus((prev) => (prev === "denied" ? "denied" : "unavailable"));
      }
    }, WARMUP_DURATION_MS);

    return () => {
      active = false;
      window.clearTimeout(timer);
      navigator.geolocation.clearWatch(watchId);
    };
  }, [attempt]);

  return { fix, status, retry };
}
