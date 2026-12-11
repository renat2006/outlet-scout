# 0002. Feature-Sliced Design (FSD) Architecture

- **Status:** Accepted
- **Date:** 2026-12-11

## Context

Outlet Scout combines two distinct surfaces (mobile field wizard with offline outbox + desktop map/table console) sharing domain entities (`country`, `city`, `outlet`, `visit`, `user`, `media`). Without enforced module boundaries, Next.js projects tend to accumulate circular imports and tangled feature folders.

## Options Considered

1. **Flat Next.js `components/` + `lib/` folders** — simple initially, degrades rapidly as features and shared domain logic grow.
2. **Feature-Sliced Design (FSD) with Steiger** — strict unidirectional layer hierarchy (`app -> pages -> widgets -> features -> entities -> shared`), explicit public APIs (`index.ts`), and automated lint enforcement in CI.
3. **Monorepo (Turborepo with separate packages)** — strong boundaries, but excessive tooling overhead for a single Next.js deployment.

## Decision

Adopt **Feature-Sliced Design** using the official Next.js App Router layout: thin route files in root `app/` re-export from `src/pages/*`, a placeholder `pages/README.md` prevents legacy Pages Router collisions, and **Steiger** enforces layer rules and public API boundaries in CI.

## Consequences

- Every slice has clear ownership and a single `index.ts` entrypoint, making parallel AI-assisted and human development predictable.
- Adding a new screen or capability requires slightly more upfront folder structure, offset by zero architectural drift verified automatically on every PR.
