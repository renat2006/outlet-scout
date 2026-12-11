# 0001. Application Stack

- **Status:** Accepted
- **Date:** 2026-12-11

## Context

Outlet Scout requires a mobile-first field audit PWA and a desktop map/table admin console, with strong TypeScript safety, fast mobile cold loads, built-in API routes, spatial queries, and S3-compatible media storage — built and deployed cleanly by a small team on a self-hosted VPS.

## Options Considered

1. **Next.js App Router + React 19 + TypeScript strict + Tailwind CSS v4 + PostgreSQL 17 (PostGIS) + Drizzle ORM + S3-compatible storage + `pg-boss`** — unified TypeScript stack, standalone container output, strong SSR/i18n support, zero external Redis dependency for job queues.
2. **Separate SPA (Vite/React) + FastAPI/Go backend** — clean boundary, but duplicates type definitions, auth middleware, build pipelines, and container memory overhead on a single VPS.
3. **Managed BaaS (Supabase / Firebase)** — rapid prototyping, but increases vendor lock-in and complicates self-hosted container deployment and regional egress control.

## Decision

Use **Next.js (App Router, `output: "standalone"`)**, **React 19**, **TypeScript (`strict` + `noUncheckedIndexedAccess`)**, **Tailwind CSS v4**, **pnpm**, and **Node 24 LTS** in containers and CI. Persistence and background processing will use **PostgreSQL 17 + PostGIS**, **Drizzle ORM**, **S3-compatible object storage**, and **`pg-boss`** (with `sharp` and `ffmpeg` in a dedicated worker container).

## Consequences

- Single repository and shared Zod validation schemas across client forms, API handlers, and database persistence.
- Standalone Next.js output produces lean container images (~120–180 MB) that start quickly and fit comfortably inside tight RAM limits.
- Background jobs (`pg-boss`) share PostgreSQL, avoiding an extra Redis container.
