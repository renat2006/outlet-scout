# Resilience & Offline-First Architecture

Field audits happen inside concrete shopping centers where cellular signal frequently drops, mobile browsers evict background tabs during camera usage, and indoor GPS drifts. Outlet Scout treats network loss and interrupted sessions as normal operating states rather than fatal errors.

---

## Priority Tiers

- **P0 (MVP Critical):** Required before any field deployment.
- **P1 (Pre-Pilot Hardening):** Completed ahead of real-device field testing.
- **P2 (Scale Enhancements):** Post-pilot improvements for multi-region scale.

---

## P0 Core Resilience Guarantees

| Capability                               | Architectural Mechanism                                                                       | User-Facing Behavior                                                                           |
| :--------------------------------------- | :-------------------------------------------------------------------------------------------- | :--------------------------------------------------------------------------------------------- |
| **Debounced Draft Autosave**             | Persist form state in IndexedDB on change                                                     | Reloading or reopening the tab shows a calm prompt to resume or discard the unfinished visit   |
| **Binary Media Persistence**             | Store compressed photo/audio `Blob` objects in IndexedDB until upload confirmation            | Photos and voice recordings survive offline reloads without hitting `localStorage` size limits |
| **Idempotent Submissions**               | Client-generated UUIDs (`client_submission_id`, `client_media_id`) with DB unique constraints | Double-taps, timeouts, and retries never create duplicate visits or media records              |
| **Two-Phase Media Upload with Resume**   | Per-file presigned `PUT` uploads with exponential backoff + jitter                            | If 2 of 4 photos succeed before signal drops, only the remaining 2 upload on reconnect         |
| **Multi-Visit Offline Outbox**           | Local queue flushed automatically on `online`, `visibilitychange`, timer, and manual trigger  | Agents can audit multiple stores offline; pending count decreases as visits sync               |
| **Non-Blocking Sync Indicator**          | Header icon (`cloud-check` / `refresh-cw` / `cloud-off`) with concise text when pending       | Never blocks form entry with a full-screen offline wall                                        |
| **Double-Submit Lock**                   | In-flight submit guard + idempotency key                                                      | Rapid taps on slow phones cannot spawn concurrent submissions                                  |
| **Request Timeouts**                     | `AbortController` timeout on network calls; retry only idempotent requests                    | Prevents forms from hanging indefinitely on weak 3G/4G connections                             |
| **Expired Session (`401`) Preservation** | Pause outbox on `401` without clearing IndexedDB                                              | Prompts agent to sign in again via Telegram; queued visits resume immediately afterward        |
| **Client-Side Photo Compression**        | Resize to `maxSide <= 1600px` and encode as `image/jpeg`                                      | Shrinks 5–8 MB phone photos to ~150–300 KB and avoids mobile Safari WebP-to-PNG fallback       |
| **Non-Blocking GPS Check**               | Warm up `watchPosition` with 12 s timeout and fallback status `unavailable`                   | Weak GPS or denied permission records status transparently without blocking submission         |
| **Google Maps URL Fallback**             | Parse full URLs offline on client; server-resolve short links with SSRF guard                 | Broken or offline links offer a 1-tap switch to the interactive Center-Pin map picker          |
| **Mirrored Validation**                  | Shared Zod rules on client & server + PostgreSQL `CHECK` constraints                          | Invalid states (`installment > total`, out-of-range coordinates) are rejected at every layer   |
| **Server-Authoritative Timestamps**      | Store both server `created_at` and device `client_created_at`                                 | Preserves true offline audit time while preventing client clock tampering                      |
| **Orphan Media Cleanup**                 | Scheduled worker removes unlinked `pending` objects older than 24 h                           | Keeps object storage clean after aborted uploads                                               |
| **Container Health & Backups**           | Container `HEALTHCHECK`, `restart: unless-stopped`, graceful `SIGTERM`, daily backups         | Automatic recovery from process crashes and safe rollback during deployments                   |

---

## P1 Hardening (Pre-Pilot)

- **Service Worker App Shell Caching:** Allows opening the new-visit form even when entering a dead zone before loading the page.
- **Chunked Audio Recording & Universal Transcoding:** Stream `timeslice` chunks into IndexedDB during recording and transcode uploaded audio to `m4a/AAC` via `ffmpeg` for reliable playback across iOS Safari and desktop browsers (with HTTP `Range 206` seeking).
- **Persistent Storage & Quota Checks:** Call `navigator.storage.persist()` and warn proactively when local quota approaches capacity.
- **Admin Error Boundaries:** A map tile failure degrades only the map pane while keeping the visits list, detail drawer, and table fully usable.
- **Endpoint Rate Limiting:** Protects authentication, URL resolution, and presigned upload endpoints with `429 Too Many Requests`.
- **Backup Restore Drill:** Periodically verify that database and media backups restore cleanly to an isolated environment.

---

## Automated Resilience Verification

End-to-end Playwright suites simulate real field failures using `context.setOffline(true)` and `page.route()` fault injection across five scenarios:

1. Offline submit -> reconnect -> automatic single-copy sync.
2. Hard tab reload mid-wizard -> draft & photo restoration.
3. Mid-batch photo upload failure -> resume without re-uploading completed files.
4. Double-submit / dropped response -> idempotent deduplication.
5. `401 Unauthorized` during sync -> queue preserved until re-authentication.
