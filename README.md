# Outlet Scout

[![CI](https://github.com/renat2006/outlet-scout/actions/workflows/ci.yml/badge.svg)](https://github.com/renat2006/outlet-scout/actions/workflows/ci.yml)

Mobile-first field retail audit web application for smartphone outlets paired with a desktop map and operations console. Piloted for **Jakarta, Indonesia**, with zero-code country and city expansion, offline-resilient visit capture, built-in `EN` / `ID` / `RU` localization, and server-side GPS proximity verification.

- **Live App:** [https://scout.renat.site](https://scout.renat.site)
- **Demo Video:** _link will be added_
- **Design System & Screens (Figma v2):** [Outlet Scout — Product Design](https://www.figma.com/design/DoS7Lu6RLlwOWghldlp7B9)
- **Architecture Docs:** [docs/architecture/README.md](./docs/architecture/README.md)

---

## Features

- **Mobile 3-step agent visit form (`/[locale]/visit/new`):**
  - Pick an existing outlet (searchable, sorted by live GPS distance) or add a new store via a Google Maps link (including SSRF-safe short link resolution) or device GPS.
  - Multi-select smartphone brands + custom brand entry, smart multibrand toggle, monthly total and installment sales with live share calculation and validation, sales source selector, and country-scoped installment/BNPL services.
  - Camera and gallery photo uploads with client-side JPEG compression (`maxSide <= 1600px`), plus optional voice note recording (`MediaRecorder` with seller consent checkbox), audio file upload, or external recording link.
- **Admin map, list, and visit drawer (`/[locale]/admin/visits`):**
  - Split-view MapLibre GL JS + OpenFreeMap clustered map paired with a filterable visit list (mobile List/Map toggle below `lg`).
  - URL-synced filters: search, city, brand, installment service, **"Without service"** whitespace mode, GPS status, and review status.
  - Slide-over visit drawer with sales KPIs, brands and installment services, full-size photos, HTTP `206` Range-streamed audio playback with consent indicator, GPS verification details, and review status controls (`New` / `Verified` / `Flagged`).
- **Zero-code countries & cities (`/[locale]/admin/geo`):** add, edit, localize (`EN` / `ID` / `RU`), toggle visibility, and archive/restore countries and cities without code deployments.
- **Telegram authentication & RBAC:** Telegram OAuth redirect with local HMAC-SHA256 verification and database-backed sessions (`agent` and `admin` roles).
- **GPS proximity check (bonus):** non-blocking `watchPosition` warmup on the agent device + server-side PostGIS `ST_Distance` classification (`Near` / `Far` / `Weak GPS` / `No GPS`).
- **Offline draft & auto-resend:** debounced `localStorage` draft persistence across reloads, offline indicator banner, and idempotent auto-resubmit (`clientSubmissionId`) when connectivity returns.
- **Multilingual UI:** full `EN`, `ID`, and `RU` localization via `next-intl`.

---

## Pilot Data (Jakarta, Indonesia)

Automatic startup migrations enable PostGIS and run an idempotent reference seed (`onConflictDoNothing`, never overwriting admin edits) with **12 smartphone brands**, **13 Indonesian installment/BNPL providers**, and **10 real Jakarta smartphone stores**:

1. **Erafone Grand Indonesia** — Grand Indonesia East Mall
2. **iBox Mall Kota Kasablanka** — Mall Kota Kasablanka
3. **Digimap Pondok Indah Mall 2** — Pondok Indah Mall 2
4. **Erafone Central Park** — Central Park Mall
5. **Samsung Experience Store Mall Kelapa Gading 2** — Summarecon Mall Kelapa Gading 2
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
