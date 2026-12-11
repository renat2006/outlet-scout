# Feature-Sliced Design (FSD) Architecture

Outlet Scout structures all application code using [Feature-Sliced Design](https://feature-sliced.design/) adapted for the Next.js App Router, and enforces layer boundaries automatically in CI with **Steiger**.

---

## 1. Directory Layout (Next.js App Router Integration)

```text
.
├── app/                     # Next.js App Router routes ONLY (thin re-exports)
│   ├── api/health/route.ts
│   ├── [locale]/
│   │   ├── layout.tsx
│   │   └── page.tsx
│   ├── layout.tsx
│   └── manifest.ts
├── pages/                   # Placeholder README preventing Next Pages Router clash with src/pages
│   └── README.md
└── src/                     # FSD root (path alias @/* -> src/*)
    ├── app/                 # Global styles, providers, i18n request/routing setup
    ├── pages/               # Full screen compositions (1:1 with routes)
    ├── widgets/             # Self-contained UI blocks combining features & entities
    ├── features/            # User interactions with business value
    ├── entities/            # Domain models, schemas, API clients, display primitives
    └── shared/              # Reusable infrastructure (ui, i18n, lib, config, api)
```

### Why Root `app/` + `src/pages/`?

Next.js reserves the folder name `pages` at the active router root. Keeping thin route entrypoints in root `app/` alongside a dummy `pages/README.md` lets FSD own `src/pages/` cleanly without triggering Next.js legacy Pages Router warnings. Files inside `app/` contain only metadata, route params handling, and re-exports from `src/pages/*`.

---

## 2. Layer Hierarchy & Import Rules

Layers are strictly ordered top to bottom. A slice may only import from layers strictly **below** it, and **only** through a slice's public API (`index.ts`):

```text
app -> pages -> widgets -> features -> entities -> shared
```

- Cross-imports between sibling slices on the same layer (e.g., `features/fill-sales` importing from `features/pick-location`) are forbidden.
- Deep internal imports (e.g., `@/shared/ui/button/button` instead of `@/shared/ui`) are forbidden.
- **Steiger** (`pnpm lint:fsd`) validates every import and public API export in CI.

---

## 3. Planned Slice Map

| Layer          | Planned Slices                                                                                                                                                                                                        | Responsibility                                                                  |
| :------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------ |
| **`pages`**    | `sign-in`, `agent-home`, `new-visit`, `my-visits`, `admin-visits`, `admin-locations`, `admin-team`                                                                                                                    | Screen-level composition mapped directly to App Router routes                   |
| **`widgets`**  | `app-shell`, `visit-list`, `visit-map`, `visit-drawer`, `visits-table`, `new-visit-wizard`                                                                                                                            | Composite layouts combining multiple features and domain entities               |
| **`features`** | `auth-telegram`, `resolve-maps-link`, `pick-location`, `fill-sales`, `upload-photos`, `record-audio`, `consent-gate`, `outbox-sync`, `filter-visits`, `review-visit`, `manage-cities`, `manage-team`, `switch-locale` | User actions, mutations, and form step interactions                             |
| **`entities`** | `country`, `city`, `outlet`, `visit`, `user`, `media`                                                                                                                                                                 | Domain types, Zod schemas, query helpers, and read-only display cards           |
| **`shared`**   | `ui`, `i18n`, `lib`, `config`, `api`                                                                                                                                                                                  | Native HTML UI primitives, `next-intl` configuration, utilities, env validation |

---

## 4. Route-to-Page Mapping

| App Router Route             | FSD Page Slice              | Audience                               |
| :--------------------------- | :-------------------------- | :------------------------------------- |
| `/[locale]`                  | `src/pages/sign-in`         | Entry / Telegram sign-in               |
| `/[locale]/agent`            | `src/pages/agent-home`      | Field agent home & draft resume        |
| `/[locale]/agent/visits/new` | `src/pages/new-visit`       | 3-step field visit wizard              |
| `/[locale]/agent/visits`     | `src/pages/my-visits`       | Agent history & pending outbox         |
| `/[locale]/admin/visits`     | `src/pages/admin-visits`    | Split-view map, drawer, table          |
| `/[locale]/admin/locations`  | `src/pages/admin-locations` | Countries & cities CRUD                |
| `/[locale]/admin/team`       | `src/pages/admin-team`      | Telegram user roles & approval         |
| `/api/health`                | Route Handler               | Container & reverse proxy health check |
