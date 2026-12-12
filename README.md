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

| Step                                    | Where                                         | What to try                                                                                                                                                                                                                                                                                                                                                  |
| :-------------------------------------- | :-------------------------------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **1. Sign in & switch language**        | [`/`](https://scout.renat.site)               | Tap **Continue with Telegram** (`@outlet_scout_bot`). Switch between **English**, **Bahasa Indonesia**, and **Русский** at any point.                                                                                                                                                                                                                        |
| **2. Screen POS-financing leads**       | `/[locale]/admin/visits`                      | Combine **`150+ units/mo`** and **`No installments`** to isolate high-volume stores still operating on Cash/QRIS only. The map, KPIs, list, and CSV evaluate the **latest report per store** and exclude stores marked `Not sure` (a screening rule, not a demand forecast). Open **Filters -> Without service** to find stores missing a specific provider. |
| **3. Inspect evidence & repeat deltas** | `/[locale]/admin/visits?visit=<id>`           | Click any store row or map marker to inspect unit changes against the preceding report, full-size counter photos, HTTP `206` streamed voice notes with consent status, PostGIS proximity distance, and `New` / `Verified` / `Flagged` controls.                                                                                                              |
| **4. Log a store visit & expand geo**   | `/[locale]/visit/new` & `/[locale]/admin/geo` | On mobile, filter to **Not yet visited by team**, open route directions, switch sales entry to **`Per day × 30`**, dictate a note, or test offline tab reload recovery. In **Countries & cities**, add a new country, city (via Google Maps link), or local BNPL service without redeploying.                                                                |

---

## Visual Tour

### 1. Three-Step Mobile Field Form (`/[locale]/visit/new`)

Built around native HTML controls (`52px` touch targets, `16px` inputs to prevent iOS Safari zoom, integer `inputMode="numeric"` keypads) so an agent can complete a kiosk report one-handed in under 90 seconds.

![Mobile 3-Step Field Wizard](./docs/assets/mobile-wizard-flow.png)

- **Step 1 — Store & team coverage:** Search seeded or previously added outlets by store name, mall, floor, or kiosk unit, sorted by live GPS distance. Filter to **stores not yet visited by the team** and launch exact turn-by-turn directions. When adding a new store, place an interactive pin on the map, paste a full or short Google Maps URL, or capture device GPS — guarded by a 150 km city-radius check and a 100 m duplicate-name warning.
- **Step 2 — Brands, daily run-rate & financing:** Select smartphone brands (plus custom entries), enter volume either monthly or via **`Per day × 30`** counter math, tap quick installment-share presets (`0%`–`50%`), record explicit financing availability (`Available` / `Cash / QRIS` / `Not sure`), and pick country-scoped BNPL, multifinance, Finance+, or `0%` EDC card providers.
- **Step 3 — Compressed photos, speech dictation & consented audio:** Capture or pick storefront photos (client-side JPEG downscale to `<= 1600px`), dictate text notes via browser Speech-to-Text (`en-US`, `id-ID`, `ru-RU`), or attach an optional voice recording / HTTPS link gated behind seller consent.

### 2. Store Prioritization, Repeat-Visit Deltas & Evidence Review (`/[locale]/admin/visits`)

The MapLibre GL JS + OpenFreeMap vector map stays fitted to the desktop viewport while the filtered list scrolls independently. Visited stores show status-coded markers and multi-visit badges; unvisited target stores appear as hollow rings (`○`).

![Admin Evidence Drawer & Repeat-Visit Comparison](./docs/assets/admin-evidence-drawer.png)

### 3. Zero-Code Countries, Cities & Financing Catalogs (`/[locale]/admin/geo`)

Operations managers add and localize countries and cities (`EN` / `ID` / `RU`), paste Google Maps coordinates, configure market IANA timezones (`Asia/Jakarta`), load or customize country-specific installment services, and archive markets non-destructively.

![Zero-Code Countries, Cities & Installment Providers](./docs/assets/admin-zero-code-geo.png)

---

## Field Nuances & Craft Details

Real field operations fail on small friction points inside busy shopping centers. Below are the specific market, physical, and data-integrity details built into Outlet Scout:

| Area                               | Field Reality in Jakarta                                                                                                                             | How Outlet Scout Handles It                                                                                                                                                                                                                                                                            |
| :--------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Counter math**                   | Kiosk staff in `ITC Roxy Mas` or `Mall Ambasador` rarely quote monthly totals; they think in phones sold per day (`5–8 pcs/day`).                    | Step 2 includes a **`Per day × 30`** input mode with live monthly conversion (`6 / day × 30 = 180 pcs/mo`) alongside direct monthly entry and quick `%` pills.                                                                                                                                         |
| **Tri-state financing status**     | Treating "agent didn't ask" the same as "store has zero installment partners" pollutes acquisition lead lists.                                       | Installment availability is explicitly **`Available`**, **`Cash / QRIS`**, or **`Not sure`**. Only confirmed `Cash / QRIS` stores appear in **`No installments`** lead screening.                                                                                                                      |
| **Local Indonesian BNPL taxonomy** | Smartphone financing in Indonesia spans PayLater apps, multifinance desks, OEM device-lock loans, and bank EDC `0%` cards.                           | Seeds **18 active OJK-aligned services** grouped by category (`Kredivo`, `SPayLater`, `Akulaku`, `Indodana`, `Home Credit`, `FIFGROUP Spektra`, `KreditPlus`, `Samsung Finance+`, `PayJoy`, `Cicilan Kartu Kredit 0%`, etc.), editable per country in `/admin/geo`.                                    |
| **Multi-floor trade centers**      | Six different phone kiosks share one building footprint in `ITC Kuningan` or `ITC Cempaka Mas`.                                                      | Outlets track `mall_name`, `floor`, and `unit_no` (searchable in one query). The 100 m duplicate check warns on matching store names while reminding the agent to verify floor and unit rather than blocking valid neighboring kiosks.                                                                 |
| **Mall dead zones & tab eviction** | Concrete basements drop 4G signal, and mobile browsers often reload the tab after opening the camera.                                                | Form fields autosave to `localStorage` while compressed photo/audio `Blob` objects persist in **IndexedDB**. When signal returns, pending blobs upload and `POST /api/visits` resubmits idempotently via `clientSubmissionId`.                                                                         |
| **Indoor GPS drift (bonus)**       | Steel-and-concrete atriums shift phone GPS by 80–300 m. Hard-blocking submission forces agents to abandon real reports.                              | Device `watchPosition` warms up asynchronously and PostGIS `ST_Distance` classifies each report (`Near <= 100 m`, `Far > 500 m`, `Weak GPS`, `No GPS`) as a **non-blocking review signal** for managers.                                                                                               |
| **Repeat visits & stale leads**    | Once a cash-only store onboards a BNPL partner on a follow-up visit, older visits must not keep flagging it as an open lead.                         | Store KPIs, map states, CSV leads, and quick filters (`150+ units/mo`, `No installments`) evaluate the **latest report per store**, while the drawer computes sales deltas against the preceding visit.                                                                                                |
| **Privacy & `UU PDP` compliance**  | Secretly recording shopkeepers creates legal exposure under Indonesia's Personal Data Protection Law (`UU PDP No. 27/2022`) and breaks retail trust. | Photo capture instructs agents not to photograph faces or IDs; voice notes are optional, collapsed by default, and gated behind a verbal disclosure script and consent checkbox, with `DELETE /api/media/[id]` right-to-erase for pending uploads and Speech-to-Text dictation for agent-only notes.   |
| **Security & export hygiene**      | Public upload, redirect, and CSV endpoints are common injection vectors.                                                                             | Media uploads verify binary magic bytes + SHA-256 digests (`nosniff`, HTTP `206` Range streaming); Google Maps short-link resolution enforces an HTTPS host allowlist and blocks private IP redirects; CSV exports prepend UTF-8 BOM and neutralize spreadsheet formula prefixes (`=`, `+`, `-`, `@`). |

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

Startup migrations enable PostGIS and run an idempotent reference seed (`onConflictDoNothing`, preserving admin edits) with **16 smartphone brands**, **18 active OJK-aligned Indonesian financing services**, and **10 real Jakarta smartphone outlets** spanning Grade-A malls and high-density ITC electronics centers:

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
