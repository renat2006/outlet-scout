# Outlet Scout

[![CI](https://github.com/renat2006/outlet-scout/actions/workflows/ci.yml/badge.svg)](https://github.com/renat2006/outlet-scout/actions/workflows/ci.yml)

Mobile-first field retail audit web application for smartphone outlets paired with a desktop map and operations console. Piloted for **Jakarta, Indonesia**, with zero-code country and city expansion, offline-resilient visit capture, built-in `EN` / `ID` / `RU` localization, and server-side GPS proximity verification.

- **Live App:** [https://scout.renat.site](https://scout.renat.site)
- **Demo Video:** _link will be added_
- **Design System & Screens (Figma v2):** [Outlet Scout — Product Design](https://www.figma.com/design/DoS7Lu6RLlwOWghldlp7B9)
- **Architecture Docs:** [docs/architecture/README.md](./docs/architecture/README.md)

---

## Features

- **Mobile 3-step agent visit form (`/[locale]/visit/new`) & visit history (`/[locale]/visit/[id]`):**
  - Pick an existing outlet (searchable by store, mall, floor, or unit/kiosk number, sorted by live GPS distance) or add a new store by placing a map pin, pasting a Google Maps link, or using device GPS. The form checks the city radius and suggests a matching store within 100 m before creating a duplicate.
  - Filter to stores the team has never visited and launch directions for the selected outlet. The admin coverage list uses all submitted visits even when the latest 500 reports fill the results page.
  - Multi-select smartphone brands + custom brand entry, smart multibrand toggle, `[Per month | Per day × 30]` run-rate calculator, quick-tap installment share pills (`0%`–`50%`), explicit `Available` / `Cash & QRIS` / `Not sure` installment availability, sales source selector, and country-scoped installment/BNPL services.
  - Camera and gallery photo uploads with client-side JPEG compression (`maxSide <= 1600px`) and privacy guidance (no faces/IDs), plus collapsible optional voice note recording (`MediaRecorder`), audio file upload, or external HTTPS recording link gated by verbal disclosure and seller consent (`UU PDP No. 27/2022`), with pending-media right-to-erase (`DELETE /api/media/[id]`).
  - Clickable recent visits on Home open a mobile receipt (`/[locale]/visit/[id]`) with submitted sales, photos, voice note, and GPS status.
- **Admin map, list, KPIs, CSV export, and visit drawer (`/[locale]/admin/visits`):**
  - Executive KPI strip (store coverage `X / Y`, latest-per-store deduplicated monthly volume, volume-weighted installment share, and review queue) + formula-safe UTF-8 BOM CSV export (`GET /api/visits/export`).
  - Split-view MapLibre GL JS + OpenFreeMap clustered map with status-distinct store markers, hollow rings for unvisited target stores, multi-visit count badges, and a filterable visit list (mobile List/Map toggle below `lg`).
  - URL-synced filters: search, city, agent, brand, installment service (including **"No installments"**), **"Exclude service"** whitespace mode, GPS status, and review status.
  - Slide-over visit drawer with sales changes against the preceding report in the 25 most recent submissions for the outlet, visit history, market-timezone timestamps (`Asia/Jakarta` / `WIB`), sales KPIs, brands and installment services, full-size photos, HTTP `206` Range-streamed audio playback with consent indicator, GPS verification details, keyboard `Escape` support, and review status controls (`New` / `Verified` / `Flagged`).
- **Zero-code countries, cities & installment services (`/[locale]/admin/geo`):** add, edit, localize (`EN` / `ID` / `RU`), configure market IANA timezones, manage country-specific BNPL/multifinance services (with 1-click market presets), toggle visibility, and archive/restore countries and cities from the admin UI.
- **Team management (`/[locale]/admin/team`):** inspect signed-in field agents and administrators with visit counts (deep-linked to `/admin/visits?agent=<uuid>`), promote/demote `agent` and `admin` roles, and block/unblock accounts with immediate session revocation and self-lockout protection.
- **Telegram authentication & RBAC:** Telegram OAuth redirect with deep-link `?next=` preservation, local HMAC-SHA256 verification, and database-backed sessions (`agent` and `admin` roles).
- **GPS proximity check (bonus):** non-blocking `watchPosition` warmup on the agent device + server-side PostGIS `ST_Distance` classification (`Near` / `Far` / `Weak GPS` / `No GPS`).
- **Offline draft, IndexedDB media blobs & auto-resend:** debounced `localStorage` draft persistence paired with IndexedDB binary photo/audio `Blob` storage across tab reloads, offline indicator banner, and idempotent auto-upload + auto-resubmit (`clientSubmissionId`) when connectivity returns.
- **Multilingual UI:** full `EN`, `ID`, and `RU` localization via `next-intl`.

---

## Pilot Data (Jakarta, Indonesia)

Automatic startup migrations enable PostGIS and run an idempotent reference seed (preserving admin visibility toggles) with **16 smartphone brands**, **20 OJK-aligned Indonesian installment/BNPL/Finance+ providers**, and **10 real Jakarta smartphone stores**:

1. **Erafone Grand Indonesia** — Grand Indonesia East Mall
2. **iBox Mall Kota Kasablanka** — Mall Kota Kasablanka
3. **Digimap Pondok Indah Mall 2** — Pondok Indah Mall 2
4. **Erafone Central Park** — Central Park Mall
5. [**Samsung Experience Store Mall Kelapa Gading 3**](https://www.samsung.com/id/offer/online-to-offline/) — Summarecon Mall Kelapa Gading 3
6. **Xiaomi Authorized Store AEON Mall Jakarta Garden City** — AEON Mall Jakarta Garden City
7. **Sumber Roxy** — ITC Roxy Mas
8. **Maujual - Mall Ambasador** — Mall Ambasador
9. **Jakarta Gadget** — ITC Kuningan
10. **Sentra Ponsel - ITC Cempaka Mas** — ITC Cempaka Mas Mega Grosir

---

## Stack

- **Frontend & API:** Next.js 16 (App Router, `standalone`), React 19, TypeScript (`strict`), Tailwind CSS v4, `next-intl` (`en` / `id` / `ru`)
- **Architecture & UI:** Feature-Sliced Design (enforced by Steiger), native HTML components in `src/shared/ui`, `Onest` typography, `lucide-react` icons
- **Maps:** MapLibre GL JS + OpenFreeMap vector tiles
- **Data & Media:** PostgreSQL 17 + PostGIS 3.5, Drizzle ORM, local Docker volume media storage port (`src/shared/storage`, ADR `0008`; S3/MinIO + `pg-boss` worker planned)
- **Auth:** Telegram OAuth redirect + server-side HMAC-SHA256 verification and database sessions
- **Quality & Delivery:** Biome 2, Steiger, Knip, Vitest + Testing Library, Playwright + axe-core, Lighthouse CI, Gitleaks, CodeQL, Lefthook, Docker + GitHub Actions

---

## Project Structure (FSD)

```text
app/                 # Thin Next.js App Router routes and API Route Handlers
pages/               # README placeholder preventing Pages Router collision
scripts/             # Build helpers (MapLibre v6 worker asset copy)
src/
├── app/             # Global styles, Tailwind v4 @theme tokens, providers, i18n setup
├── pages/           # Screen compositions mapped 1:1 to routes
├── widgets/         # Composite UI sections (AdminShell, VisitsMap)
├── features/        # User interactions, forms, and mutations
├── entities/        # Domain models, Zod schemas, and server queries
└── shared/          # Native HTML UI kit (ui/), db/, storage/, i18n/, lib/, config/
drizzle/             # SQL migrations (including PostGIS setup)
docs/                # Public architecture docs and ADRs
deploy/              # Generic production compose and rollout scripts
```

---

## Local Development

1. Copy environment template and fill in database and Telegram bot values:

   ```bash
   cp .env.example .env
   ```
2. Start PostgreSQL 17 with PostGIS (`postgis/postgis:17-3.5-alpine`) matching `DATABASE_URL`.
3. Install dependencies and start the development server (migrations and the Jakarta pilot seed run automatically on startup):

   ```bash
   pnpm install
   pnpm dev
   ```

### Local Scripts

```bash
pnpm install        # Install dependencies
pnpm dev            # Copy MapLibre worker and run local dev server
pnpm check          # Biome, TypeScript, Steiger (FSD), Knip, and Vitest
pnpm format         # Format codebase with Biome
pnpm build          # Copy MapLibre worker and run standalone production build
pnpm test           # Unit & component tests
pnpm test:e2e       # Playwright responsive + axe tests (4 viewports)
pnpm lhci           # Lighthouse CI mobile audit against production build
```

---

## Contribution Flow

All changes land via short-lived branches and pull requests verified by CI. See [CONTRIBUTING.md](./CONTRIBUTING.md) for commit conventions, FSD boundaries, and local hook setup.

---

## Who Did What

- **Renat ([@renat2006](https://github.com/renat2006)):** product owner — set product scope, made all architecture, stack, and UI/UX design decisions, reviewed every pull request, ran live field testing on real mobile and desktop devices, and provisioned production infrastructure.
- **AI agents:** conducted market/domain research, drafted Figma screens, wrote application code, migrations, translations, and automated tests under continuous human direction and review.

## How AI Was Used

- **Parallel discovery:** specialized research agents analyzed the Jakarta smartphone retail and BNPL market, competitor field-audit apps, product requirements, UX constraints, and stack trade-offs.
- **Design workflow:** Mobbin UI references and Figma MCP were used to iterate on a clean, multilingual design system before coding.
- **Plan-and-execute delivery:** an agentic coding assistant shipped small, atomic PRs from explicit plans, supplemented by an independent second-opinion review model for architecture checks.
- **Automated verification:** every AI-authored PR passed strict CI gates (Biome, TypeScript, Steiger FSD, Knip, Vitest, Playwright across 4 viewports + axe accessibility, Lighthouse CI, Gitleaks, and CodeQL) before merge. Humans decided; AI executed.
