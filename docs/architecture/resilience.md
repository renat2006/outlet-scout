# Resilience & Offline Architecture

Field audits take place inside multi-story concrete shopping centers where cellular signal drops unexpectedly, mobile browsers evict background tabs when opening the camera, and indoor GPS drifts by 50–250 m. Outlet Scout treats network loss, weak GPS, and interrupted sessions as normal operating conditions rather than fatal errors.

---

## 1. Implemented Production Guarantees

| Capability                              | Mechanism in Production Code                                                                                              | User-Facing Behavior                                                                                 |
| :-------------------------------------- | :------------------------------------------------------------------------------------------------------------------------ | :--------------------------------------------------------------------------------------------------- |
| **Debounced Draft Autosave**            | Persist wizard state in `localStorage` (`visit-draft.ts`) on every edit                                                   | Reloading or reopening the tab restores entries with a clear `Draft restored` / `Start over` bar     |
| **IndexedDB Binary Media Persistence**  | Store compressed photo and voice `Blob` objects in IndexedDB (`draft-media-idb.ts`)                                       | Captured photos and voice notes survive offline page reloads without hitting `localStorage` caps     |
| **Automatic Reconnect Upload & Submit** | `online` listener uploads any `savedLocally` blobs via `POST /api/media` and resubmits `POST /api/visits`                 | Tapping `Send visit` offline queues submission and finishes automatically when signal returns        |
| **Idempotent Visit Deduplication**      | Client-generated `clientSubmissionId` (UUID) with PostgreSQL `UNIQUE` constraint on `visits.client_submission_id`         | Double-taps, retries, and dropped HTTP responses never create duplicate visit rows                   |
| **Client-Side JPEG Compression**        | Canvas downscale to `maxSide <= 1600px` and `image/jpeg` encoding before IndexedDB save & upload                          | Shrinks 5–8 MB phone camera photos to ~150–300 KB for fast 3G/4G uploads in busy malls               |
| **Non-Blocking PostGIS Proximity**      | Device `watchPosition` warmup + server-side PostGIS `ST_Distance` (`verified`, `mismatch`, `low_accuracy`, `unavailable`) | Poor indoor mall GPS never blocks an agent from submitting; managers see a transparent review cue    |
| **3-Way Location Fallback**             | Interactive MapLibre center-pin picker, Google Maps URL parser + SSRF-safe short-link resolver, and device GPS            | If indoor GPS fails or a short link cannot resolve offline, agents place a pin directly on map       |
| **100 m Duplicate Store Guard**         | Haversine + normalized store-name check within 100 m and 150 km city-center radius check                                  | Prevents duplicate kiosk entries when two agents audit the same trade center                         |
| **Magic-Byte & SHA-256 Media Check**    | Server inspects binary file headers (`detectMediaMime`), computes SHA-256, and sets `X-Content-Type-Options: nosniff`     | Rejects spoofed `Content-Type` uploads and corrupted payloads before touching storage                |
| **Mirrored Validation**                 | Shared Zod schemas on client & server + PostgreSQL constraints (`sales_installment <= sales_total`, lat/lng bounds)       | Invalid sales ratios or out-of-bounds coordinates are caught consistently at every layer             |
| **Dual Device & Server Timestamps**     | Store both server `created_at` and device `client_created_at`, rendered in the market's IANA timezone (`Asia/Jakarta`)    | Preserves true field capture time for delayed offline syncs while keeping an authoritative audit log |
| **Map Error Boundary & Split Fallback** | `MapErrorBoundary` around MapLibre GL JS in `/[locale]/admin/visits` and `LocationPicker`                                 | If WebGL or vector tiles fail on a restricted client, filters, KPIs, list, and drawer stay usable    |
| **Readiness Gate & Auto-Rollback**      | `/api/ready` checks live DB connectivity post-migration; `deploy/remote-deploy.sh` rolls back on unhealthy startup        | Broken releases automatically revert to the previous container SHA within 60 seconds                 |

---

## 2. Automated Fault & Edge-Case Verification (`e2e/`)

Playwright end-to-end suites (`e2e/visits.spec.ts`, `e2e/field.spec.ts`, `e2e/priorities.spec.ts`, `e2e/admin-visits.spec.ts`) verify real failure and data-integrity scenarios:

1. **Lost connection after photo capture:** Simulate offline state (`context.setOffline(true)`), capture a store visit, verify `Saved on phone` / pending sync feedback, restore network, and confirm single-copy submission.
2. **Idempotent retry safety:** Re-POST the same `clientSubmissionId` and assert zero duplicate database records.
3. **Latest-report lead invalidation:** Submit a high-volume cash-only report (`150+ units/mo` + `No installments`), confirm the store appears as a lead, then submit a newer report where installments are active or `Not sure`, and verify the store immediately drops out of the lead selection.
4. **Repeat-visit comparison & exact route links:** Verify sales delta calculation against the preceding report and exact destination coordinates on outbound navigation links.

---

## 3. Planned Scale-Out Extensions

When pilot volume grows beyond single-VPS operations into multi-country field teams:

- **Multi-visit IndexedDB outbox:** Allow queueing an entire multi-hour offline mall sweep (10+ stores) before returning to cellular coverage.
- **S3/R2 storage adapter ([ADR-0008](../decisions/0008-media-storage-port.md)):** Add an S3 presigned driver behind `src/shared/storage` without changing media domain logic.
- **Background worker (`pg-boss` + `ffmpeg`):** Transcode diverse mobile audio containers (`audio/webm`, `audio/ogg`) to universal `m4a/AAC` and prune abandoned `pending` uploads older than 24 hours.
