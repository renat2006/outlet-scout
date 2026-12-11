# 0004. Self-Hosted Container Deployment

- **Status:** Accepted
- **Date:** 2026-12-11

## Context

The application must be deployed with automatic HTTPS on `scout.renat.site`, zero-downtime-friendly health checks, automated rollbacks, and predictable fixed cost — without leaking server internals, credentials, or environment files in a public repository.

## Options Considered

1. **Managed PaaS (Vercel + managed Postgres + managed S3)** — fast setup, but external bandwidth/storage fees, harder control over regional Telegram API egress, and multi-vendor sprawl.
2. **Self-hosted VPS running Docker Compose behind a host reverse proxy + GitHub Actions CI/CD** — full operational control, automatic TLS at the host proxy layer, immutable GHCR images, isolated non-root deploy user, and automatic rollback via `/api/health`.

## Decision

Deploy as an immutable multi-stage Docker image published to **GitHub Container Registry (GHCR)** on merges to `main`, rolled out via GitHub Actions over SSH to a least-privilege deploy user on a **self-hosted VPS behind a host reverse proxy** (automatic TLS). Containers bind only to the host loopback interface, enforce memory and log-rotation limits, verify `/api/health` for up to 60 s with automatic rollback to the previous image tag, and prune stale images after each release.

## Consequences

- Complete separation between public repository code and private server configuration (injected via GitHub Secrets and host-local `.env` files).
- Future phases add PostgreSQL/PostGIS, object storage, and background worker services directly to the same Compose topology without platform migration.
- Requires disciplined disk pruning and backup automation on the host.
