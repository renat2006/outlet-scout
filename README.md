# Outlet Scout

Field agent web application for auditing smartphone retail outlets, with a live map and admin console.

> **Status:** Research phase (architecture and stack TBD).

## Overview

Field agents walk retail areas (pilot market: **Jakarta, Indonesia**) and log smartphone store visits from their phones. Admins monitor coverage on a map, inspect visit details (photos & audio), and manage countries/cities without code changes.

## Core Requirements

- **Agent Form (mobile-first):**
  - Location via map pin or Google Maps link; mall or store name.
  - Brands carried, multibrand flag.
  - Monthly unit sales (total) and installment sales share/count.
  - Available installment / BNPL providers at the outlet.
  - Photo upload/capture and audio recording (or recording link).
- **Admin Console:**
  - Map and list views of all visits.
  - Visit details viewer with photos and audio playback.
  - Dynamic management of countries and cities (no code deploy).
- **Authentication:** Sign in via Telegram.
- **Seed Data:** 10 real smartphone retail outlets in Jakarta.
- **Bonus:** GPS proximity verification (check that the agent is physically near the outlet).

## Deliverables

- Public repository (this repo)
- Live deployed application *(TBD)*
- 2–3 minute demo video *(TBD)*

## Repository Layout

- `docs/` — project documentation.
- `docs/decisions/` — lightweight Architecture Decision Records (ADRs).

## Team & Roles

*(TBD)*

## How We Used AI

*(TBD — to be documented as development progresses)*

## License

[MIT](./LICENSE)
