# Outlet Scout — System Architecture

## 1. Product Context

Outlet Scout is a mobile-first web application for field scouting of smartphone stores, paired with an operations and acquisition-screening console.

- **Pilot market:** Jakarta, Indonesia — built for both multi-floor electronics trade centers (`ITC Roxy Mas`, `Mall Ambasador`, `ITC Cempaka Mas`) and Grade-A shopping malls (`Grand Indonesia`, `Pondok Indah Mall 2`, `Kota Kasablanka`).
- **Primary business loop:** Field agents record store coordinates, smartphone brands, monthly unit volume, active POS financing partners, and photo/audio evidence from a phone. Operations managers screen stores by their **latest report** (for example combining `150+ units/mo` with `No installments` or `Without service` to spot POS-financing onboarding leads), compare repeat visits against preceding reports, and coordinate remaining team coverage.
- **Zero-code geographic expansion:** Countries, localized city names (`EN` / `ID` / `RU`), market IANA timezones, map centers, and country-scoped installment/BNPL providers are managed directly in `/[locale]/admin/geo` without code deployments.
- **Field constraints:** Reinforced-concrete malls cause intermittent cellular drops, mobile browser tab evictions during camera capture, and 50–250 m indoor GPS drift. Offline draft/blob persistence and non-blocking GPS classification are first-class architectural requirements.

---

## 2. Live Production Topology

```mermaid
flowchart TB
    Agent["Field Agent Phone Browser / PWA\n(Mobile Safari & Chrome · EN / ID / RU)"]
    Admin["Operations Manager Browser\n(Viewport-Fitted MapLibre & Screening Console)"]

    Proxy["Host Reverse Proxy\n(Automatic TLS · zstd/gzip · Security Headers)"]
    Web["Next.js 16 Standalone Container\nFSD Architecture · App Router · Route Handlers"]
    DB[("PostgreSQL 17 + PostGIS 3.5\nDrizzle ORM · Spatial GiST · Sessions")]
    Media[("Mounted Media Volume\nsrc/shared/storage Port · HTTP 206 Range")]
    S3[("S3-Compatible Object Storage\nSwap-In Driver Boundary · ADR-0008")]

    TGOAuth["oauth.telegram.org\n(Redirect Sign-In)"]
    Maps["Google Maps Short Links\n(SSRF-Guarded Resolver)"]
    Tiles["OpenFreeMap Vector Tiles\n(MapLibre GL JS)"]

    Agent -->|"HTTPS"| Proxy
    Admin -->|"HTTPS"| Proxy
    Proxy -->|"Loopback HTTP"| Web

    Web -->|"SQL & PostGIS ST_Distance"| DB
    Web -->|"Magic-Byte Verified Save / Range Stream"| Media
    Media -.->|"Scale-Out Driver Swap"| S3

    Agent -.->|"OAuth Redirect"| TGOAuth
    Web -.->|"Allowlisted HEAD/GET"| Maps
    Agent -.->|"Vector Tiles"| Tiles
    Admin -.->|"Vector Tiles"| Tiles
```

### Runtime Components

1. **Web Application (`Next.js 16` standalone):** Single stateless Node container serving locale-aware App Router pages (`/en`, `/id`, `/ru`), authenticated JSON/CSV/media Route Handlers, `/api/health` liveness, and `/api/ready` database readiness.
2. **Spatial Database (`PostgreSQL 17` + `PostGIS 3.5`):** Stores geography catalogs, outlets (`geometry(Point, 4326)` with GiST index), visits, normalized brand/provider join tables, media metadata, users, and SHA-256 hashed sessions. Startup migrations enable PostGIS and run an idempotent reference seed (`onConflictDoNothing`).
3. **Media Storage Port (`src/shared/storage`, [ADR-0008](../decisions/0008-media-storage-port.md)):** Narrow server-only port (`saveObject`, `statObject`, `openReadStream`, `deleteObject`) backed in v1 by a persistent Docker volume (`MEDIA_DIR=/app/data/media`). Uploads verify binary magic bytes (JPEG, PNG, WebP, MP4/M4A, WebM, Ogg, MP3, WAV), compute SHA-256 digests, enforce owner/admin access on `/api/media/[id]`, stream audio with HTTP `206 Partial Content`, and support pending-media right-to-erase (`DELETE /api/media/[id]`). Switching to S3/R2 later requires only a second adapter behind `src/shared/storage`.
4. **Telegram Authentication ([ADR-0007](../decisions/0007-telegram-login-db-sessions.md)):** Redirect flow against `oauth.telegram.org` verified locally on the server via `HMAC-SHA256(SHA256(TELEGRAM_BOT_TOKEN), data_check_string)` with `crypto.timingSafeEqual` — requiring zero outbound runtime calls from the app server to Telegram APIs during sign-in.

---

## 3. Data Model Overview

| Table                   | Purpose                                           | Key Columns                                                                                                                                                                                                                             |
| :---------------------- | :------------------------------------------------ | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `countries`             | Active and archived markets                       | `id`, `iso_code`, `name_i18n`, `currency`, `default_locale`, `timezone`, `center_lat`, `center_lng`, `default_zoom`, `is_active`, `archived_at`                                                                                         |
| `cities`                | Zero-code selectable cities                       | `id`, `country_id`, `slug`, `name_i18n`, `center_lat`, `center_lng`, `default_zoom`, `is_active`, `archived_at`                                                                                                                         |
| `brands`                | Global smartphone brands (16 seeded)              | `id`, `slug`, `name`, `sort_order`, `is_active`                                                                                                                                                                                         |
| `installment_providers` | Country-scoped financing services (18 OJK seeded) | `id`, `country_id`, `slug`, `name`, `type (bnpl/multifinance/oem/bank_card/other)`, `sort_order`, `is_active`                                                                                                                           |
| `outlets`               | Physical retail stores (10 real Jakarta stores)   | `id`, `city_id`, `seed_key`, `store_name`, `mall_name`, `floor`, `unit_no`, `address`, `location (geometry Point 4326, GiST)`, `gmaps_url`, `location_source`                                                                           |
| `visits`                | Submitted field reports                           | `id`, `client_submission_id (UUID)`, `outlet_id`, `agent_id`, `is_multibrand`, `sales_total`, `sales_installment`, `installment_status`, `sales_source`, `distance_m`, `gps_status`, `review_status`, `created_at`, `client_created_at` |
| `visit_brands`          | Normalized smartphone brands per visit            | `visit_id`, `brand_id`                                                                                                                                                                                                                  |
| `visit_providers`       | Normalized installment services per visit         | `visit_id`, `provider_id`                                                                                                                                                                                                               |
| `media`                 | Storefront photos and consented voice notes       | `id`, `visit_id`, `uploaded_by`, `kind`, `storage_path`, `mime_type`, `size_bytes`, `sha256`, `status (pending/attached)`, `duration_sec`, `consent_logged`                                                                             |
| `users`                 | Telegram-authenticated agents and admins          | `id`, `telegram_id`, `first_name`, `last_name`, `username`, `photo_url`, `role (agent/admin)`, `status (active/blocked)`, `last_login_at`                                                                                               |
| `sessions`              | Revocable server sessions                         | `id`, `user_id`, `token_hash (SHA-256)`, `user_agent`, `expires_at`, `last_seen_at`                                                                                                                                                     |

---

## 4. Core Request & Operational Flows

### Field Capture, Offline Recovery & Duplicate Prevention (`/[locale]/visit/new`)

1. **Outlet Selection & Coverage (Step 1):** Agents search existing city outlets by store, mall, floor, or kiosk unit (sorted by live Haversine distance), filter to **stores not yet visited by the team**, and open exact route directions. When registering a new store, agents can place an interactive pin on a MapLibre picker (`LocationPicker`), paste a full or short Google Maps URL (`POST /api/geo/resolve-maps-url` with allowlisted hosts and SSRF redirect checks), or capture device GPS. Before creating a new outlet, the form checks a 150 km city radius and warns if a store with a matching name already exists within 100 m.
2. **Counter Sales & Financing (Step 2):** Supports multi-brand chip selection + custom brands, `[Per month | Per day × 30]` run-rate entry (matching how Indonesian counter staff quote daily sales), quick installment-share pills, and explicit tri-state financing availability (`Available` / `Cash & QRIS` / `Not sure`) so unknown answers never pollute cash-only lead lists.
3. **Evidence, Dictation & Privacy Compliance (Step 3):** Compresses photos client-side to JPEG (`maxSide <= 1600px`), offers optional browser Speech-to-Text dictation (`en-US`, `id-ID`, `ru-RU`) for quick notes without recording third-party voices, and gates optional voice recordings/links behind an explicit `UU PDP No. 27/2022` seller disclosure and consent checkbox.
4. **Offline Persistence & Idempotent Sync:** Form fields autosave to `localStorage` while compressed photo/audio `Blob` objects persist in IndexedDB (`draft-media-idb.ts`). If connectivity drops mid-visit, pending media uploads and `POST /api/visits` (keyed by `clientSubmissionId`) complete automatically once the connection returns.

```mermaid
sequenceDiagram
    participant Phone as Agent Phone
    participant Local as localStorage + IndexedDB
    participant API as Next.js Route Handlers
    participant DB as PostgreSQL + PostGIS

    Phone->>Local: Autosave draft fields + compressed photo/audio Blobs
    alt Online
        Phone->>API: POST /api/media (magic-byte + SHA-256 check)
        API-->>Phone: 201 { id }
        Phone->>API: POST /api/visits (clientSubmissionId + GPS fix)
        API->>DB: Upsert by client_submission_id + PostGIS ST_Distance
        DB-->>API: 201 Created / 200 Existing
        API-->>Phone: Visit receipt + clear local draft & IndexedDB blobs
    else Connection Lost
        Local-->>Phone: Keep "Saved on phone" state & pending submit flag
        Note over Phone,API: Automatic media upload + visit submit on `online` event
    end
```

### Latest-Report Screening & Evidence Review (`/[locale]/admin/visits`)

- **Latest-per-store prioritization:** Quick filters (`150+ units/mo`, `No installments`, and their combined `potential` state) evaluate the **latest report received per store** across the map, list, KPIs, and UTF-8 BOM CSV export (`GET /api/visits/export`). Stores where installment availability was marked `Not sure` remain excluded from confirmed `No installments` leads.
- **Viewport-fitted split view:** The MapLibre GL JS vector map stays fitted to the desktop viewport while filtered results scroll independently (`VisitsSplitLayout`). Unvisited target stores render as hollow rings (`○`), multi-visit outlets display report counts, and GPS anomalies highlight clearly without discarding agent data.
- **Repeat-visit comparison & review:** Opening `?visit=<uuid>` launches `VisitDetailDrawer` with sales deltas against the preceding report for that store, full-size lightbox photo inspection, HTTP `206` Range-streamed audio with consent metadata, market-timezone timestamps (`Asia/Jakarta`), and `New` / `Verified` / `Flagged` review controls.

---

## 5. Automated Delivery & Rollback

1. **CI Quality Gates (`.github/workflows/ci.yml`):** Every pull request and push to `main` runs Biome 2, TypeScript (`strict` + `noUncheckedIndexedAccess`), Steiger (FSD rules), Knip (unused code/exports/dependencies), Vitest, Playwright + `@axe-core/playwright` across 4 viewports and 3 locales, Lighthouse CI mobile budgets, Gitleaks secret scanning, and Docker Buildx verification.
2. **Immutable GHCR Image & Rollback:** Merges to `main` publish a multi-stage Node 24 standalone image to `ghcr.io` tagged by commit SHA. The rollout script restarts the application container, polls `/api/ready` and `/api/health`, automatically rolls back to the previous known-good image tag if readiness fails within 60 seconds, and prunes old images.

---

## 6. Further Reading

- [Feature-Sliced Design (FSD) Map](./fsd.md)
- [Authentication, Sessions & Readiness](./auth.md)
- [UI System & Native Components Policy](./ui.md)
- [Resilience & Offline Architecture](./resilience.md)
- [Quality Gates & Verification](./quality.md)
- [Architecture Decision Records (ADRs)](../decisions/)
