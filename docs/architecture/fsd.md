# Feature-Sliced Design (FSD) Architecture

Outlet Scout organizes application code according to [Feature-Sliced Design](https://feature-sliced.design/) adapted for the Next.js App Router, and enforces layer boundaries automatically in CI with **Steiger** (`pnpm lint:fsd`).

---

## 1. Directory Layout (Next.js App Router Integration)

```text
.
├── app/                         # Next.js App Router routes & API Route Handlers ONLY
│   ├── api/
│   │   ├── auth/{telegram,logout}/route.ts
│   │   ├── geo/resolve-maps-url/route.ts
│   │   ├── health/route.ts
│   │   ├── ready/route.ts
│   │   ├── media/{route.ts,[id]/route.ts}
│   │   ├── outlets/route.ts
│   │   └── visits/{route.ts,export/route.ts}
│   ├── [locale]/
│   │   ├── admin/{visits,geo,team}/page.tsx
│   │   ├── app/page.tsx
│   │   ├── auth/telegram/page.tsx
│   │   ├── visit/{new,[id]}/page.tsx
│   │   ├── layout.tsx
│   │   └── page.tsx
│   ├── icons/[size]/route.tsx
│   ├── icon.svg
│   └── manifest.ts
├── pages/                       # Placeholder README preventing Next Pages Router clash with src/pages
│   └── README.md
└── src/                         # FSD root (path alias @/* -> src/*)
    ├── app/                     # Global styles, Tailwind v4 @theme tokens, providers, i18n setup
    ├── pages/                   # Screen-level compositions mapped 1:1 to App Router routes
    ├── widgets/                 # Composite UI blocks combining features and entities
    ├── features/                # User interactions, forms, and mutations
    ├── entities/                # Domain models, Zod schemas, server queries, and primitives
    └── shared/                  # Native HTML UI kit, Drizzle DB, storage port, i18n, config, utilities
```

### Why Root `app/` + `src/pages/`?

Next.js reserves `pages` at the active router root. Keeping thin route entrypoints in root `app/` alongside a placeholder `pages/README.md` lets FSD own `src/pages/` cleanly without triggering Next.js legacy Pages Router collisions. Files inside `app/[locale]/` handle metadata, locale/session guards, and re-exports from `src/pages/*`.

---

## 2. Layer Hierarchy & Import Rules

Layers are ordered strictly top to bottom. A slice may only import from layers **below** it, and only through each slice's public API (`index.ts`):

```text
app -> pages -> widgets -> features -> entities -> shared
```

- Cross-imports between sibling slices on the same layer are forbidden.
- Deep internal imports bypassing a slice's `index.ts` are forbidden.
- **Steiger** validates every import and public API export in `pnpm check` and CI.

---

## 3. Implemented Slice Map

| Layer          | Slices                                                                                                                         | Responsibility                                                                                    |
| :------------- | :----------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------ |
| **`pages`**    | `sign-in`, `auth-callback`, `home`, `visit-new`, `visit-detail`, `admin-visits`, `admin-geo`, `admin-team`                     | Screen compositions mapped directly to App Router pages                                           |
| **`widgets`**  | `admin-shell`, `visits-map`                                                                                                    | Desktop operations navigation shell and MapLibre GL JS vector map with Error Boundary             |
| **`features`** | `auth-telegram`, `sign-out`, `locale-switch`, `submit-visit`, `resolve-maps-link`, `review-visit`, `manage-geo`, `manage-team` | User actions, 3-step field wizard + IndexedDB media persistence, map pinning, and admin mutations |
| **`entities`** | `geo`, `outlet`, `visit`, `media`, `user`, `session`                                                                           | Domain types, Zod validation schemas, and Drizzle/PostGIS query modules                           |
| **`shared`**   | `ui`, `db`, `storage`, `i18n`, `lib`, `config`                                                                                 | Native HTML primitives, database schema & seed, storage port, `next-intl` catalogs, and helpers   |

---

## 4. Route-to-Page Mapping

| Route                        | Handler / FSD Slice       | Purpose                                                                            |
| :--------------------------- | :------------------------ | :--------------------------------------------------------------------------------- |
| `/[locale]`                  | `src/pages/sign-in`       | Entry screen with Telegram OAuth sign-in and locale switcher (`EN` / `ID` / `RU`)  |
| `/[locale]/auth/telegram`    | `src/pages/auth-callback` | Decodes `#tgAuthResult` fragment and exchanges it for an `HttpOnly` session        |
| `/[locale]/app`              | `src/pages/home`          | Field agent home: quick launch, admin shortcuts, and recent visit receipts         |
| `/[locale]/visit/new`        | `src/pages/visit-new`     | 3-step mobile field visit wizard with offline draft & IndexedDB media recovery     |
| `/[locale]/visit/[id]`       | `src/pages/visit-detail`  | Submitted visit receipt with sales breakdown, photos, audio, and GPS status        |
| `/[locale]/admin/visits`     | `src/pages/admin-visits`  | Viewport-fitted MapLibre map, lead screening presets, KPIs, CSV export & drawer    |
| `/[locale]/admin/geo`        | `src/pages/admin-geo`     | Zero-code countries, localized cities, and country-scoped installment providers    |
| `/[locale]/admin/team`       | `src/pages/admin-team`    | Telegram member directory, role promotion/demotion, and account block/unblock      |
| `/api/health` & `/api/ready` | Route Handlers            | Container liveness probe (`/api/health`) and DB migration readiness (`/api/ready`) |
