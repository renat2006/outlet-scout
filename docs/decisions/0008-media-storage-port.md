# 0008. Media Storage Port (Local Volume First, S3-Ready)

- **Status:** Accepted
- **Date:** 2026-12-12

## Context

Field agents upload compressed store photos and voice recordings from mobile browsers. Running a dedicated S3 server container (such as MinIO) alongside PostgreSQL and Next.js on a memory-constrained VPS adds unnecessary RAM overhead during early rollout, while hardcoding filesystem calls into route handlers would make a future S3 migration painful.

## Options Considered

1. **Dedicated MinIO container from day one** — S3 API parity immediately, but consumes 256–512 MiB of extra RAM plus another container to back up and monitor.
2. **Storage port (`src/shared/storage`) with a local Docker volume driver now and S3 driver later** — zero extra runtime memory, native HTTP `Range` streaming, server-generated paths (`YYYY/MM/<uuid>.<ext>`), and a clean boundary to swap in an S3-compatible backend when traffic or multi-node scaling requires it.

## Decision

Introduce a narrow server-only storage port (`saveObject`, `statObject`, `openReadStream`, `deleteObject`) backed by a mounted Docker volume (`MEDIA_DIR=/app/data/media`). Client browsers compress photos to JPEG (`maxSide <= 1600px`) before upload, avoiding server-side image transcoding dependencies. Media reads are gated behind authenticated `/api/media/[id]` with owner/admin authorization, `X-Content-Type-Options: nosniff`, and HTTP `206` byte-range support.

## Consequences

- Zero additional containers or npm dependencies for media storage in Phase 5.
- Switching to S3 or R2 later only requires adding a second driver behind `src/shared/storage` and migrating existing blobs by `media.storage_path`.
- Media backups on a single host simply archive the `media` Docker volume alongside PostgreSQL dumps.
