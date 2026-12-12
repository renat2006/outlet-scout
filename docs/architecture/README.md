# Outlet Scout — System Architecture

## 1. Product Context

Outlet Scout is a mobile-first web application for field retail audits of smartphone stores, paired with an operations admin console.

- **Pilot market:** Jakarta, Indonesia — designed for both multi-floor trade centers (high kiosk density per building footprint) and modern Grade-A retail malls.
- **Zero-code geographic expansion:** Countries, localized city names (`EN` / `ID` / `RU`), map centers, and country-scoped installment/BNPL providers are managed directly in the admin console without code deployments.
- **Field constraints:** Concrete malls cause intermittent mobile connectivity, mobile Safari tab evictions during camera capture, and 50–250 m indoor GPS drift. Offline-first resilience and non-blocking GPS checks are core architectural requirements.

---

## 2. Container Architecture

```mermaid
flowchart TB
    Agent["Field Agent Browser / PWA\n(Mobile Safari & Chrome · EN/ID/RU)"]
    Admin["Operations Admin Browser\n(Desktop Split-View Map & Table)"]

    Proxy["Host Reverse Proxy\n(Automatic TLS, zstd/gzip, security headers)"]
    Web["Next.js App Router (Standalone)\nFSD Architecture · API Routes · SSR"]
    Worker["Background Worker (pg-boss)\nThumbnails (sharp) · Audio (ffmpeg) · Cleanup"]
    DB[("PostgreSQL 17 + PostGIS\nDrizzle ORM · Sessions · Visits")]
    S3[("S3-Compatible Object Storage\nPhotos & Audio Blobs")]

    TGWidget["Telegram Login Widget\n(Browser OAuth)"]
    Egress["EU Egress Proxy\n(Telegram Bot API)"]
    Tiles["MapLibre GL JS +\nOpenFreeMap Vector Tiles"]

    Agent -->|"HTTPS"| Proxy
    Admin -->|"HTTPS"| Proxy
    Proxy -->|"Loopback HTTP"| Web

    Web -->|"SQL / Spatial Queries"| DB
    Web -->|"Presigned PUT / Range GET"| S3
    Worker -->|"Job Queue & Updates"| DB
    Worker -->|"Process Media & Orphan Cleanup"| S3

    Agent -.->|"Client Sign-In"| TGWidget
    Web -.->|"Bot API Verification"| Egress
    Agent -.->|"Vector Map Tiles"| Tiles
    Admin -.->|"Vector Map Tiles"| Tiles
```

### Runtime Services (Phased Rollout)

1. **Web Application (Phase 1 / Live Scaffold):** Stateless Next.js App Router standalone container exposing `/api/health` and locale-aware routes (`/en`, `/id`, `/ru`).
2. **Database (Phase 2):** PostgreSQL 17 with PostGIS for spatial outlet deduplication (`ST_DWithin`), server-side GPS proximity checks, and Drizzle ORM migrations.
3. **Object Storage & Background Worker (Phase 2+):** S3-compatible bucket for direct two-phase media uploads plus a `pg-boss` worker running `sharp` (thumbnails) and `ffmpeg` (transcoding recorded audio to universal `m4a/AAC` for iOS Safari playback).
4. **Telegram Integration:** Client-side Telegram Login Widget backed by server-side HMAC verification and database sessions, with outbound Bot API traffic routed through a dedicated EU egress proxy where required.

---

## 3. Data Model Overview

| Entity                  | Purpose                                              | Key Attributes                                                                                                                                                                                                                          |
| :---------------------- | :--------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `countries`             | Active and planned markets                           | `id`, `iso_code`, `name_i18n`, `currency`, `default_locale`, `timezone`, `center_lat`, `center_lng`, `default_zoom`, `is_active`, `archived_at`                                                                                         |
| `cities`                | Zero-code selectable cities                          | `id`, `country_id`, `slug`, `name_i18n`, `center_lat`, `center_lng`, `default_zoom`, `is_active`, `archived_at`                                                                                                                         |
| `brands`                | Global smartphone brands                             | `id`, `slug`, `name`, `sort_order`, `is_active`                                                                                                                                                                                         |
| `installment_providers` | Country-scoped BNPL / installment services           | `id`, `country_id`, `slug`, `name`, `type (bnpl/multifinance/oem/bank_card/other)`, `sort_order`, `is_active`                                                                                                                           |
| `outlets`               | Physical retail points (PostGIS)                     | `id`, `city_id`, `seed_key`, `store_name`, `mall_name`, `floor`, `unit_no`, `address`, `location (geometry Point 4326, GiST)`, `gmaps_url`, `location_source`                                                                           |
| `visits`                | Individual field audit records                       | `id`, `client_submission_id (UUID)`, `outlet_id`, `agent_id`, `is_multibrand`, `sales_total`, `sales_installment`, `installment_status`, `sales_source`, `distance_m`, `gps_status`, `review_status`, `created_at`, `client_created_at` |
| `visit_brands`          | Normalized smartphone brands per visit               | `visit_id`, `brand_id`                                                                                                                                                                                                                  |
| `visit_providers`       | Country-scoped BNPL / installment services per visit | `visit_id`, `provider_id`                                                                                                                                                                                                               |
| `media`                 | Photos and audio attachments                         | `id`, `visit_id`, `kind`, `storage_path`, `mime_type`, `size_bytes`, `status (pending/attached)`, `duration_sec`, `consent_logged`                                                                                                      |
| `users`                 | Telegram-authenticated agents and admins             | `id`, `telegram_id`, `first_name`, `last_name`, `username`, `photo_url`, `role (agent/admin)`, `status (active/blocked)`, `last_login_at`                                                                                               |
| `sessions`              | Server-verified auth sessions                        | `id`, `user_id`, `token_hash (SHA-256)`, `user_agent`, `expires_at`, `last_seen_at`                                                                                                                                                     |

### Zero-Code Geography, Team Management & Admin Visits Map

Admins manage countries and cities directly at `/{locale}/admin/geo` with localized `EN` / `ID` / `RU` names, market IANA timezones (`Asia/Jakarta`), map center coordinates (pasted from Google Maps links or entered directly), visibility toggles, and non-destructive archival. Startup migrations enable PostGIS and run an idempotent reference seed (`onConflictDoNothing` on natural keys) that populates Indonesia, Jakarta, 12 smartphone brands, 13 Indonesian installment providers, and 10 real Jakarta outlets without ever overwriting admin edits or archives.

At `/{locale}/admin/team`, admins inspect all Telegram-authenticated members alongside visit counts and last activity, promote/demote `agent` and `admin` roles, and block/unblock accounts with immediate database session revocation and self-lockout protection.

At `/{locale}/admin/visits`, admins filter visits via URL query parameters (city, agent, brand, installment provider, "no installments", whitespace "exclude service", GPS status, review status, search), inspect outlet visit history, photos, HTTP `206` Range-streamed audio, and GPS checks in a `?visit=<uuid>` slide-over drawer, and browse status-colored, multi-visit-aggregated outlets on a MapLibre GL JS + OpenFreeMap vector map (`src/widgets/visits-map`) wrapped in an Error Boundary fallback.

---

## 4. Core Request Flows

### Visit Submission & Offline Resilience

The 3-step agent wizard (`/{locale}/visit/new`) implements online and offline-resilient capture: client-side JPEG photo compression (`maxSide <= 1600px`), IndexedDB persistence of pending photo/audio `Blob`s paired with `localStorage` draft autosave (`src/features/submit-visit/lib/draft-media-idb.ts` and `visit-draft.ts`), authenticated uploads to `POST /api/media` backed by the storage port (`src/shared/storage`, ADR `0008`), SSRF-safe short Google Maps link resolution (`POST /api/geo/resolve-maps-url`), and idempotent transactional visit creation (`POST /api/visits` keyed by `client_submission_id`) with server-side PostGIS `ST_Distance` GPS proximity checks and automatic upload + resubmit when connectivity returns.

```mermaid
sequenceDiagram
    participant U as Agent Phone
    participant IDB as IndexedDB (Drafts & Outbox)
    participant API as Next.js API
    participant DB as PostgreSQL

    U->>IDB: Autosave form fields & compressed media blobs
    U->>IDB: Tap "Send visit" -> enqueue with client_submission_id
    alt Online
        IDB->>API: POST /api/visits (idempotent UUID)
        API->>DB: Validate (Zod + DB CHECK) & upsert by UUID
        DB-->>API: 201 Created / 200 Existing
        API-->>IDB: Confirmed -> mark synced & clear blobs
    else Offline or Timeout
        IDB-->>U: Show "Saved on this phone" (non-blocking)
        Note over IDB,API: Auto-retry on online event, visibilitychange, or manual "Try now"
    end
```

### Two-Phase Media Upload

1. Client compresses photos to JPEG (`maxSide <= 1600px`) and persists binary `Blob` objects in IndexedDB.
2. For each pending media item, client requests a presigned upload URL (`POST /api/media/presign`) keyed by `client_media_id`.
3. Client uploads the file directly to object storage (`PUT`) with per-file retry (exponential backoff + jitter). Files that already succeeded are never re-uploaded on retry.
4. Once all files confirm (`POST /api/media/complete`), the background worker generates thumbnails / `m4a` audio and marks records `ready`.

---

## 5. Deployment Overview

Deployments are fully automated from `main` using GitHub Actions:

1. **Quality & Security Gates:** Every pull request and push to `main` runs Biome lint/format, TypeScript strict checks, Steiger (FSD architecture rules), Knip (dead code/dependency checks), Vitest unit tests, Playwright multi-viewport + axe accessibility tests, Lighthouse CI mobile performance budgets, and Gitleaks secret scanning.
2. **Immutable Container Build:** On merges to `main`, GitHub Actions builds a multi-stage standalone Node 24 container image and publishes it to GitHub Container Registry (`ghcr.io`) tagged by commit SHA and `latest`.
3. **Automated Rollout with Healthcheck & Rollback:** The `deploy` job pushes `deploy/compose.prod.yml` and `deploy/remote-deploy.sh` over SSH to a dedicated least-privilege deploy account on a self-hosted VPS behind a host reverse proxy (automatic TLS). The rollout script pulls the new SHA image, restarts the container, polls the local `/api/health` endpoint for up to 60 seconds, rolls back automatically to the previous known-good tag if health checks fail, and prunes stale images to protect disk capacity.

---

## 6. Further Reading

- [Feature-Sliced Design (FSD) Map](./fsd.md)
- [Authentication, Sessions & Readiness](./auth.md)
- [UI System & Native Components Policy](./ui.md)
- [Resilience & Offline Architecture](./resilience.md)
- [Quality Gates & Verification](./quality.md)
- [Architecture Decision Records (ADRs)](../decisions/)
