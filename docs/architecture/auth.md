# Authentication, Sessions & Readiness

## 1. Telegram OAuth Redirect Flow

Outlet Scout authenticates users with Telegram using our own native button rather than an embedded third-party iframe, preserving visual consistency and full mobile browser compatibility.

```mermaid
sequenceDiagram
    participant B as Browser
    participant W as Next.js Server
    participant T as oauth.telegram.org
    participant DB as PostgreSQL

    B->>W: GET /{locale}
    W-->>B: Sign-in page with oauth.telegram.org link (bot_id, origin, return_to)
    B->>T: User confirms Telegram login
    T-->>B: Redirect to /{locale}/auth/telegram#tgAuthResult=<base64url JSON>
    B->>B: Decode fragment and strip hash via history.replaceState
    B->>W: POST /api/auth/telegram (JSON payload)
    W->>W: Validate payload (Zod), HMAC-SHA256 signature, and auth_date window
    W->>DB: Upsert user (refresh profile, apply admin role list) & create session
    W-->>B: 200 OK + Set-Cookie: os_session (HttpOnly, SameSite=Lax)
    B->>W: Navigate to /{locale}/app
```

## 2. Signature Verification

Verification is performed strictly on the server with no outbound calls to Telegram APIs:

1. Validate payload structure with Zod (`id`, `first_name`, optional `last_name`/`username`/`photo_url`, `auth_date`, and 64-character hex `hash`).
2. Build `data_check_string` from all non-null fields except `hash`, formatted as `key=value`, sorted alphabetically by key, and joined by `\n`.
3. Derive `secret = SHA256(TELEGRAM_BOT_TOKEN)` and compute `HMAC-SHA256(secret, data_check_string)`.
4. Compare digests with `crypto.timingSafeEqual` after length validation.
5. Reject payloads where `auth_date` is older than 24 hours (`86400s`) or more than `60s` in the future.

## 3. Database-Backed Sessions & Roles

- **Opaque tokens:** Sessions generate 32 cryptographically random bytes encoded as `base64url`. Only the SHA-256 hex digest is persisted in `sessions.token_hash`.
- **Cookie flags:** `os_session` is set with `HttpOnly`, `SameSite=Lax`, `Path=/`, 30-day `Max-Age`, and `Secure` whenever `NEXT_PUBLIC_APP_URL` uses `https:`.
- **Sliding renewal:** Active sessions with less than 15 days remaining are extended by 30 days on read.
- **Sign-out:** `POST /api/auth/logout` deletes the session row, expires `os_session`, and responds with `303 See Other` to `/{locale}`.
- **Roles & status:** New users default to `agent`. Users whose Telegram ID appears in `ADMIN_TELEGRAM_IDS` are promoted to `admin` on login; all other users retain their existing role. Users with `status = blocked` receive `403`.

## 4. Liveness vs. Readiness Probes

- `GET /api/health` is liveness-only (`200` with app version) and never touches the database.
- `GET /api/ready` verifies database connectivity (`SELECT 1`) after startup Drizzle migrations complete (`200` when ready, `503` otherwise). Production deployments poll `/api/ready` before finalizing rollout and trigger automatic rollback if readiness fails.
