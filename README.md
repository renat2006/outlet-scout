# Outlet Scout

[![CI](https://github.com/renat2006/outlet-scout/actions/workflows/ci.yml/badge.svg)](https://github.com/renat2006/outlet-scout/actions/workflows/ci.yml)

Mobile-first field retail audit web application for smartphone outlets paired with a desktop map and operations console. Piloted for **Jakarta, Indonesia**, with zero-code country and city expansion, offline-first submission resilience, built-in `EN` / `ID` / `RU` localization, and non-blocking GPS proximity verification.

- **Live App:** [https://scout.renat.site](https://scout.renat.site)
- **Design System & Screens (Figma v2):** [Outlet Scout — Product Design](https://www.figma.com/design/DoS7Lu6RLlwOWghldlp7B9)
- **Architecture Docs:** [docs/architecture/README.md](./docs/architecture/README.md)

---

## Stack

- **Frontend & API:** Next.js (App Router, `standalone`), React 19, TypeScript (`strict`), Tailwind CSS v4, `next-intl` (`en` / `id` / `ru`)
- **Architecture & UI:** Feature-Sliced Design (enforced by Steiger), native HTML components in `src/shared/ui`, `Onest` typography, `lucide-react` icons
- **Maps:** MapLibre GL JS + OpenFreeMap vector tiles
- **Data & Media (phased rollout):** PostgreSQL 17 + PostGIS, Drizzle ORM, S3-compatible object storage, `pg-boss` worker (`sharp` + `ffmpeg`)
- **Auth:** Telegram Login Widget + server-verified DB sessions
- **Quality & Delivery:** Biome 2, Steiger, Knip, Vitest + Testing Library, Playwright + axe-core, Lighthouse CI, Gitleaks, Lefthook, Docker + GitHub Actions

---

## Project Structure (FSD)

```text
app/                 # Thin Next.js App Router routes (re-export from src/pages/*)
pages/               # README placeholder preventing Pages Router collision
src/
├── app/             # Global styles, Tailwind v4 @theme tokens, providers, i18n setup
├── pages/           # Screen compositions mapped 1:1 to routes
├── widgets/         # Composite UI sections
├── features/        # User interactions and mutations
├── entities/        # Domain models and read-only primitives
└── shared/          # Native HTML UI kit (ui/), i18n/, lib/, config/, api/
docs/                # Public architecture docs and ADRs
deploy/              # Generic production compose and rollout scripts
```

---

## Local Scripts

```bash
pnpm install        # Install dependencies
pnpm dev            # Run local development server
pnpm check          # Biome, TypeScript, Steiger (FSD), Knip, and Vitest
pnpm format         # Format codebase with Biome
pnpm build          # Production standalone build
pnpm test           # Unit & component tests
pnpm test:e2e       # Playwright responsive + axe accessibility tests (4 viewports x 3 locales)
pnpm lhci           # Lighthouse CI mobile audit against production build
```

---

## Contribution Flow

All changes land via short-lived branches and pull requests verified by CI. See [CONTRIBUTING.md](./CONTRIBUTING.md) for commit conventions, FSD boundaries, and local hook setup.

---

## Team & AI Usage

_To be completed before final project submission (team roles and AI-assisted development workflow summary)._
