# 0006. MapLibre GL JS and OpenFreeMap

- **Status:** Accepted
- **Date:** 2026-12-11

## Context

Both the mobile Center-Pin picker and the desktop admin split-view require smooth vector maps with clustering, spiderfy popovers for dense multi-floor malls (e.g., ITC Roxy Mas), and zero per-load billing risk during pilots and demos.

## Options Considered

1. **Google Maps JavaScript API** — familiar POI data, but requires billing credentials, strict quota/TOS restrictions, and per-load pricing.
2. **Mapbox GL JS** — polished vector styling, but proprietary license and token/quota management.
3. **MapLibre GL JS + OpenFreeMap vector tiles** — open-source WebGL vector renderer, zero API keys or usage fees, crisp custom light map styling, and a clean upgrade path to self-hosted PMTiles.

## Decision

Use **MapLibre GL JS** rendered with **OpenFreeMap** vector tiles for both the mobile location picker and the desktop admin map. Keep Google Maps strictly as an optional input source (pasting a store's Google Maps URL) and an outbound deep link ("Open in Google Maps").

## Consequences

- Zero map API keys in client bundles or public configuration.
- Full control over light map styling, uniform cluster circles, and spiderfy overlays matching the v2 design system.
- Admin map views are wrapped in an Error Boundary so transient tile outages never block the visits list, detail drawer, or table.
