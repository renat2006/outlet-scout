# Outlet Scout

[![CI](https://github.com/renat2006/outlet-scout/actions/workflows/ci.yml/badge.svg)](https://github.com/renat2006/outlet-scout/actions/workflows/ci.yml)
[![Live App](https://img.shields.io/badge/Live_App-scout.renat.site-2453FF)](https://scout.renat.site/en)
[![Video Demo](https://img.shields.io/badge/%E2%96%B6_Video_Demo-2m_33s_%C2%B7_1080p-0D0E11)](https://scout.renat.site/demo)
[![Telegram Bot](https://img.shields.io/badge/Telegram-@outlet__scout__bot-26A5E4)](https://t.me/outlet_scout_bot)
[![Figma v2](https://img.shields.io/badge/Figma-Design_System_v2-0B0B0F)](https://www.figma.com/design/DoS7Lu6RLlwOWghldlp7B9)

**English** · [Русский](./README.ru.md) · [Bahasa Indonesia](./README.id.md)

Outlet Scout is a mobile-first web application for field scouting of smartphone stores and POS-financing lead discovery. Field agents log store locations, brand mix, monthly unit volume, active installment providers, and photo/voice evidence from a phone; operations managers review reports on a live vector map, compare repeat visits, and expand into new countries and cities without code changes.

![Outlet Scout — Operations Map & Mobile Field Wizard](./docs/assets/hero-overview.png)

- **Live Production App:** [scout.renat.site/en](https://scout.renat.site/en) ([`/ru`](https://scout.renat.site/ru) · [`/id`](https://scout.renat.site/id))
- **Product Demo Video (`2m 33s` · `1080p`):** [Watch in Browser](https://scout.renat.site/demo) · [Direct MP4](https://scout.renat.site/demo/outlet-scout-demo.mp4) · [Repo Copy](./docs/assets/outlet-scout-demo.mp4) · [Release `v1.0.0` Master](https://github.com/renat2006/outlet-scout/releases/tag/v1.0.0)
- **Telegram Sign-In Bot:** [@outlet_scout_bot](https://t.me/outlet_scout_bot)
- **Product Design & CJM (Figma v2):** [Outlet Scout — Product Design](https://www.figma.com/design/DoS7Lu6RLlwOWghldlp7B9)
- **Architecture & ADRs:** [docs/README.md](./docs/README.md)

---

## Product Demo (2:33)

[![Outlet Scout — Product Walkthrough (2m 33s · 1080p)](./docs/assets/demo-video-poster.png)](https://scout.renat.site/demo)

**[▶ Watch Interactive Player (`scout.renat.site/demo`)](https://scout.renat.site/demo)** · **[Direct `1080p` Stream](https://scout.renat.site/demo/outlet-scout-demo.mp4)** · **[Repository MP4 (`docs/assets/`)](./docs/assets/outlet-scout-demo.mp4)** · **[Studio Master (`v1.0.0` Release)](https://github.com/renat2006/outlet-scout/releases/download/v1.0.0/outlet-scout-demo-1080p-master.mp4)**

| Timestamp                                         | Flow                           | What is demonstrated                                                                                                                                                             |
| :------------------------------------------------ | :----------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [**`0:00`**](https://scout.renat.site/demo?t=0)   | **System Overview**            | How the mobile field wizard and desktop MapLibre operations console connect on the Jakarta pilot.                                                                                |
| [**`0:17`**](https://scout.renat.site/demo?t=17)  | **Step 1 — Store & GPS**       | One-tap Telegram sign-in, GPS distance sorting, unvisited team coverage filter, multi-floor `ITC` search, map pin & 100 m duplicate guard.                                       |
| [**`0:39`**](https://scout.renat.site/demo?t=39)  | **Step 2 — Volume & BNPL**     | Counter math (`Per day × 30`: `6/day -> 180/mo`), tri-state financing (`Available` / `Cash & QRIS` / `Not sure`), and 18 OJK services.                                           |
| [**`1:00`**](https://scout.renat.site/demo?t=60)  | **Step 3 — Offline & Consent** | Speech dictation, `UU PDP` seller audio consent gate, dropped network inside a concrete mall, `IndexedDB` photo retention, and idempotent auto-send.                             |
| [**`1:22`**](https://scout.renat.site/demo?t=82)  | **Lead Screening & CSV**       | Viewport-fitted MapLibre map, hollow unvisited rings (`○`), `150+ units/mo` + `No installments` lead filter by latest store report, and CSV export.                              |
| [**`1:43`**](https://scout.renat.site/demo?t=103) | **Evidence & PostGIS GPS**     | `Sumber Roxy` drawer with `+40 pcs/mo` repeat-visit growth after onboarding Home Credit, full-size photo lightbox, streamed audio, and non-blocking `11 m` PostGIS verification. |
| [**`2:06`**](https://scout.renat.site/demo?t=126) | **Zero-Code Geo & `i18n`**     | Adding `Surabaya` via a Google Maps URL without code, OJK financing catalog, Telegram team roles, and live `RU -> ID -> EN` switching.                                           |

---

## Try It in 2 Minutes

| Step                                   | Where                                         | What to try                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| :------------------------------------- | :-------------------------------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **1. Sign in & switch language**       | [`/`](https://scout.renat.site)               | Tap **Continue with Telegram** (`@outlet_scout_bot`). Switch between **English**, **Bahasa Indonesia**, and **Русский** at any point.                                                                                                                                                                                                                                                                                                                 |
| **2. Screen POS-financing leads**      | `/[locale]/admin/visits`                      | Combine **`150+ units/mo`** and **`No installments`**, or filter instantly by **Mall / Trade center** (`ITC Roxy Mas`, `Mall Ambasador`, etc.) without clicking an Apply button. The map, KPIs, list, and CSV evaluate the **latest report per store** with zero `"unknown"` gaps; co-located kiosks inside one mall automatically fan out into spider rings on zoom.                                                                                 |
| **3. Inspect slot photos & voice**     | `/[locale]/admin/visits?visit=<id>`           | Click any store row or map marker to inspect unit deltas vs. the preceding report, slot-tagged photos (**`1. Signage & entrance`** and **`2. Counter & POS`**), HTTP `206` streamed voice reports, compact PostGIS proximity (`18 m` or `8.4 km`), and one-click **`✓ Verified & next →`** review flow.                                                                                                                                               |
| **4. Run Mall conveyor & auto-search** | `/[locale]/visit/new` & `/[locale]/admin/geo` | Complete the **single-screen 5-point research checklist**: pick a Mall in 1 tap (or live-search any store/address), auto-infer brands (`iBox -> Apple`), enter monthly sales + active OJK services, attach both photo slots + voice report, and tap **`Save & next in {Mall}`** to keep Mall + Floor locked for the next kiosk. In **Countries & cities**, add a city via live auto-search and run **1-click OSM discovery** of malls & phone stores. |

---

## Visual Tour

### 1. Single-Screen Zero-Gap Field Checklist & Mall Conveyor (`/[locale]/visit/new`)

Redesigned in **v2** from a 3-step multi-mode wizard into a strict **single-screen vertical 5-point research checklist** (`52px` touch targets, `16px` inputs without iOS Safari zoom, integer `inputMode="numeric"` keypads). There are zero `"unknown / not asked"` loopholes and zero manual Google Maps link-pasting inputs — every requested research field is auto-assisted and mandatory:

![Mobile Field Research Checklist](./docs/assets/mobile-wizard-flow.png)

- **1. Location & Store (`In a Mall` / `Streetfront`):** Auto-detects the nearest seeded Mall via GPS or searches live POIs (`Photon` + `Nominatim` + local DB) with zero URL pasting. Selecting a Mall unlocks a **1-tap Mall conveyor** (`Floor` + `Unit / kiosk #` + `Store name` with live suggestions of existing kiosks in that mall and instant brand auto-selection for chains like `iBox`, `Samsung`, `Xiaomi`). Streetfront mode supports live POI search or tapping the city map with automatic reverse geocoding.
- **2. Smartphone Brands (auto-derived format):** Tap brand chips or add a missing brand inline via **`+ Brand`** (saved directly into the catalog — no comma-separated free text and no manual `Multibrand` toggle; `Monobrand` vs. `Multibrand · N` is derived automatically on client and server).
- **3. Monthly Sales & Installment Services:** Enter **Total monthly sales** and **Installment units/mo** (with quick `%` share chips), or tap **`No installments (cash / QRIS)`** (which locks installment units to `0`). When installments exist, at least one active provider must be selected from **20 OJK-supervised services** (or added inline via **`+ Service`**).
- **4. Concrete Photo Slots:** Two explicit required slots — **`1. Signage & entrance (unit number)`** and **`2. Counter & checkout (installment POS / QRIS)`** — plus optional extra showcase photos, compressed client-side to `<= 1600px` JPEG.
- **5. Mandatory Voice Report & Mall Conveyor Submit:** One direct voice block (`● Record audio` in 1 tap or attach an audio file / HTTPS recording link) plus an optional 2-line comment. Tapping **`Save & next in {Mall}`** submits the report and immediately opens the next kiosk card with **City + Mall + Floor** pre-filled.

### 2. Spider-Ring Mall Map, Instant Filters & Slot Evidence (`/[locale]/admin/visits`)

The MapLibre GL JS + OpenFreeMap vector map stays fitted to the desktop viewport while filters (Mall, Review status, Agent, Service, Missing service, and `280ms` debounced search) apply immediately without submit buttons. Multiple kiosks inside the same Mall spread into clickable spider rings at high zoom, and the detail drawer pairs slot-badged photos with a **`✓ Verified & next →`** review conveyor.

![Admin Evidence Drawer & Repeat-Visit Comparison](./docs/assets/admin-evidence-drawer.png)

### 3. Auto-Discovered Countries, Cities & 2026 OJK Catalogs (`/[locale]/admin/geo`)

Operations managers pick an ISO country preset in 1 click (auto-filling `EN` / `ID` / `RU` names via `Intl.DisplayNames`, currency, IANA timezone, and market installment providers), search cities live via OpenStreetMap (`Photon` / `Nominatim`) with automatic center coordinates and bounding boxes, and trigger **automatic OSM discovery** of Malls (`[shop=mall]`) and Smartphone Stores (`[shop=mobile_phone]`) without pasting links or deploying code.

![Zero-Code Countries, Cities & Installment Providers](./docs/assets/admin-zero-code-geo.png)

---

## Field Nuances & Craft Details

Real field operations fail on small friction points inside busy shopping centers. Below are the specific market, physical, and data-integrity details built into Outlet Scout:

| Area                                | Field Reality in Jakarta                                                                                                               | How Outlet Scout Handles It                                                                                                                                                                                                                                                                       |
| :---------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Zero-gap field assignment**       | Optional fields and `"Not sure"` statuses produce incomplete research tables that operations teams cannot act on.                      | Single-screen **5-point mandatory checklist**: location/mall, brands, monthly total + installment units/providers (or explicit `Cash / QRIS`), 2 concrete photo slots (`Signage` + `Counter/POS`), and a voice report.                                                                            |
| **Auto-search & OSM discovery**     | Asking scouts or admins to copy-paste Google Maps links on a phone wastes time and breaks inside native apps.                          | Live **POI / Mall / City auto-search** (`Photon` + `Nominatim` + local DB), map-tap reverse geocoding, 1-click ISO country presets, and **1-click OSM scraping** of malls and smartphone stores per city.                                                                                         |
| **First-class Mall conveyor**       | An agent in `ITC Roxy Mas` or `Mall Ambasador` surveys 15–30 kiosks per floor back-to-back.                                            | Dedicated `malls` entity + **`Save & next in {Mall}`** sticky action keeps **City + Mall + Floor** locked across consecutive kiosks while spider-ring markers keep co-located mall kiosks individually clickable on the admin map.                                                                |
| **2026 OJK BNPL & multifinance**    | Smartphone financing in Indonesia spans digital credit/PayLater apps, counter multifinance desks, OEM device-lock loans, and `0%` EDC. | Seeds **20 active OJK-aligned services** (`Kredivo`, `SPayLater`, `Akulaku`, `Indodana`, `JULO`, `Home Credit`, `FIFGROUP Spektra`, `KreditPlus`, `AEON Credit Service`, `MegaZip`, `BFI Finance`, `Adira Finance`, `Samsung Finance+`, `PayJoy`, `Cicilan Kartu Kredit 0%`, etc.) + `+ Service`. |
| **Mall dead zones & tab eviction**  | Concrete basements drop 4G signal, and mobile browsers often reload the tab after opening the camera.                                  | Form fields autosave to `localStorage` while slot-tagged photo/audio `Blob` objects persist in **IndexedDB**. When signal returns, pending blobs upload and `POST /api/visits` resubmits idempotently via `clientSubmissionId`.                                                                   |
| **Remote / home entry & GPS drift** | Agents sometimes finish logging reports from home or hotel Wi-Fi after leaving an underground mall; hard radius blocks lose real data. | Store coordinates always come from the selected **Mall / auto-searched POI / city map pin** (never hard-blocked by the agent's current country or 150 km distance), while device GPS is recorded passively via PostGIS (`On-site · 18 m` vs. `Logged off-site · 8.4 km`).                         |
| **Repeat visits & stale leads**     | Once a cash-only store onboards a BNPL partner on a follow-up visit, older visits must not keep flagging it as an open lead.           | Store KPIs, map states, CSV leads, and quick filters (`150+ units/mo`, `No installments`) evaluate the **latest report per store**, while the drawer computes sales deltas against the preceding visit.                                                                                           |
| **Security & export hygiene**       | Public upload, external geo search, and CSV endpoints are common injection vectors.                                                    | Media uploads verify binary magic bytes + SHA-256 digests (`nosniff`, HTTP `206` Range streaming); server geo lookups cache & timeout-bound requests; CSV exports prepend UTF-8 BOM and neutralize spreadsheet formula prefixes (`=`, `+`, `-`, `@`).                                             |

---

## Architecture & Project Structure

```mermaid
flowchart LR
    Phone["Agent Phone Browser\n(localStorage + IndexedDB Blobs)"]
    Admin["Admin Console\n(MapLibre GL + Screening Filters)"]
    App["Next.js 16 Standalone\n(FSD Layers · Route Handlers)"]
    DB[("PostgreSQL 17 + PostGIS 3.5\n(Drizzle ORM · GiST Spatial Index)")]
    Media[("Media Storage Port\n(Docker Volume · HTTP 206 Range)")]
    TG["Telegram OAuth\n(Server HMAC-SHA256)"]

    Phone -->|"HTTPS"| App
    Admin -->|"HTTPS"| App
    App -->|"SQL & ST_Distance"| DB
    App -->|"Verified Blobs"| Media
    Phone -.->|"Redirect Sign-In"| TG
```

### Stack

- **Application:** Next.js 16 (App Router, `standalone`), React 19, TypeScript (`strict`, `noUncheckedIndexedAccess`), Tailwind CSS v4, `next-intl` (`en` / `id` / `ru`)
- **UI Architecture:** Feature-Sliced Design enforced by **Steiger**, zero-headless native HTML primitives in `src/shared/ui` ([ADR-0003](./docs/decisions/0003-native-html-components.md)), `Onest` Latin + Cyrillic typography, `lucide-react` icons
- **Maps & Spatial Data:** MapLibre GL JS + OpenFreeMap vector tiles ([ADR-0006](./docs/decisions/0006-maplibre-openfreemap.md)), PostgreSQL 17 + PostGIS 3.5 (`geometry(Point, 4326)`), Drizzle ORM
- **Auth & Media:** Telegram OAuth redirect with local HMAC-SHA256 signature verification and revocable DB sessions ([ADR-0007](./docs/decisions/0007-telegram-login-db-sessions.md)), server storage port (`src/shared/storage`, [ADR-0008](./docs/decisions/0008-media-storage-port.md))
- **Quality & Delivery:** Biome 2, Steiger, Knip, Vitest + Testing Library, Playwright + `@axe-core/playwright`, Lighthouse CI, Gitleaks, CodeQL, Lefthook, Docker + GitHub Actions auto-deploy with `/api/ready` rollback

### Feature-Sliced Design Layout

```text
app/                 # Thin Next.js App Router pages and API Route Handlers
pages/               # Placeholder preventing Next.js legacy Pages Router collision
scripts/             # Build helpers (MapLibre v6 CSP worker copy)
src/
├── app/             # Global styles, Tailwind v4 @theme tokens, providers, i18n routing
├── pages/           # Screen compositions (sign-in, home, visit-new, visit-detail, admin-*)
├── widgets/         # Composite UI blocks (admin-shell, visits-map with Error Boundary)
├── features/        # User actions (submit-visit, manage-geo, manage-team, review-visit, auth-*)
├── entities/        # Domain models, Zod schemas, and server queries (geo, outlet, visit, media, user, session)
└── shared/          # Native HTML UI kit (ui/), Drizzle schema & seed (db/), storage/, i18n/, lib/, config/
drizzle/             # SQL migrations (including PostGIS extension & spatial indexes)
docs/                # Architecture guides (docs/architecture/) and ADRs (docs/decisions/)
deploy/              # Production Compose specification and health-checked rollout script
```

Detailed guides: [System Architecture](./docs/architecture/README.md) · [FSD Map](./docs/architecture/fsd.md) · [Auth & Sessions](./docs/architecture/auth.md) · [Native UI System](./docs/architecture/ui.md) · [Offline Resilience](./docs/architecture/resilience.md) · [Quality Gates](./docs/architecture/quality.md) · [ADRs 0001–0008](./docs/decisions/)

---

## Jakarta Pilot Dataset (10 Real Smartphone Stores)

Startup migrations enable PostGIS and run an idempotent reference seed (`onConflictDoNothing`, preserving admin edits) with **16 smartphone brands**, **20 active OJK-aligned Indonesian financing services** (including `JULO` and `MegaZip`), **12 Jakarta malls & ITC electronics centers**, and **10 real Jakarta smartphone outlets**:

| #   | Store                                                                                                    | Mall / Trade Center             | Floor & Unit          | Format                         |
| :-- | :------------------------------------------------------------------------------------------------------- | :------------------------------ | :-------------------- | :----------------------------- |
| 1   | **Erafone Grand Indonesia**                                                                              | Grand Indonesia East Mall       | `3A · 22`             | Flagship multibrand            |
| 2   | **iBox Mall Kota Kasablanka**                                                                            | Mall Kota Kasablanka            | `UG · 36–38`          | Apple authorized reseller      |
| 3   | **Digimap Pondok Indah Mall 2**                                                                          | Pondok Indah Mall 2             | `GF`                  | Apple authorized reseller      |
| 4   | **Erafone Central Park**                                                                                 | Central Park Mall               | `1 · 102`             | Mall multibrand                |
| 5   | [**Samsung Experience Store Mall Kelapa Gading 3**](https://www.samsung.com/id/offer/online-to-offline/) | Summarecon Mall Kelapa Gading 3 | `—`                   | Monobrand OEM flagship         |
| 6   | **Xiaomi Authorized Store AEON Mall Jakarta Garden City**                                                | AEON Mall Jakarta Garden City   | `GF · G-32`           | Monobrand OEM store            |
| 7   | **Sumber Roxy**                                                                                          | ITC Roxy Mas                    | `Lantai Dasar · 86`   | ITC trade-center kiosk         |
| 8   | **Maujual - Mall Ambasador**                                                                             | Mall Ambasador                  | `Lantai 3 · 5`        | Trade-center trade-in & retail |
| 9   | **Jakarta Gadget**                                                                                       | ITC Kuningan                    | `3 (Jembatan 2) · 42` | ITC bridge multibrand counter  |
| 10  | **Sentra Ponsel - ITC Cempaka Mas**                                                                      | ITC Cempaka Mas Mega Grosir     | `4 · Blok A No. 7–8`  | Mass-market ITC counter        |

---

## Local Development & Quality Gates

### Quick Start

1. Copy the environment template and set PostgreSQL and Telegram bot credentials:

   ```bash
   cp .env.example .env
   ```
2. Start PostgreSQL 17 with PostGIS (`postgis/postgis:17-3.5-alpine`) matching `DATABASE_URL`.
3. Install dependencies and start the app (PostGIS migrations and the Jakarta reference seed run automatically on boot):

   ```bash
   pnpm install
   pnpm dev
   ```

### Verification Commands

| Command         | What it verifies                                                                                                                                                                                                                                                                |
| :-------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `pnpm check`    | Runs **Biome 2** (`lint`/format), **TypeScript** (`tsc --noEmit`), **Steiger** (FSD boundaries), **Knip** (unused files/exports/deps), and **Vitest** unit/component suites                                                                                                     |
| `pnpm test:e2e` | **Playwright + `@axe-core/playwright`** across 4 viewports (`360×740`, `390×844`, iPad Mini, `1440×900`) and 3 locales (`en`, `id`, `ru`): zero horizontal overflow, `>= 44×44 px` touch targets, accessibility, offline media recovery, and lead invalidation on repeat visits |
| `pnpm lhci`     | **Lighthouse CI** mobile audit against the production build (`Performance >= 0.90`, `Accessibility >= 0.95`, `Best Practices >= 0.95`, `SEO >= 0.90`)                                                                                                                           |
| `pnpm build`    | Copies the MapLibre CSP worker and compiles the standalone production bundle                                                                                                                                                                                                    |

All changes land through short-lived branches and pull requests gated by CI (`quality`, `e2e`, `lighthouse`, `secrets`, `image`). See [CONTRIBUTING.md](./CONTRIBUTING.md) for commit and FSD conventions.

---

## Who Did What

[**Renat**](https://github.com/renat2006) owned product framing, domain scoping for Indonesian smartphone retail, UX direction (Figma v2 design system, native HTML component policy, and multilingual layout rules), system architecture (ADRs `0001`–`0008`), CI/CD and VPS rollout infrastructure, and final acceptance testing on live builds.

## How AI Was Used

We ran a spec-first workflow rather than ad-hoc prompt coding:

1. **Domain & compliance discovery before code:** Specialized research passes mapped Jakarta retail formats (Grade-A malls vs. multi-floor `ITC` kiosk centers), OJK-licensed BNPL/multifinance/Finance+ providers, shopkeeper counter habits (`pcs/day × 30`), and Indonesia's `UU PDP No. 27/2022` audio consent rules, which we froze into ADRs (`docs/decisions/`) and a Figma v2 UI kit before scaffolding application slices.
2. **Implementation paired with independent blind audits:** AI coding agents accelerated FSD slice implementation, SQL/PostGIS queries, and `EN` / `ID` / `RU` translations, while a separate `Codex` agent audited the deployed production app with zero internal context to expose UX friction, edge-case filter conflicts, and repeat-visit lead prioritization gaps.
3. **Deterministic acceptance gates:** Every AI-assisted change had to pass Biome, strict TypeScript, Steiger FSD boundary checks, Knip dead-code checks, Vitest, Lighthouse CI, and multi-viewport Playwright + axe E2E scenarios — including dropped connections after photo capture, idempotent retries, and newer store reports invalidating outdated cash-only leads.
