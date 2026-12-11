# 0007. Telegram Login Widget and Database Sessions

- **Status:** Accepted
- **Date:** 2026-12-11

## Context

Field agents and operations admins need frictionless sign-in via Telegram without managing passwords, while working reliably across standard mobile browsers (iOS Safari, Android Chrome) and desktop browsers.

## Options Considered

1. **Telegram Mini App (`WebApp`)** — native inside Telegram, but restricts full-screen mobile browser camera/file/IndexedDB workflows and complicates desktop admin console ergonomics.
2. **Telegram Login Widget + Server-Side HMAC Verification + Database Sessions** — works in any mobile or desktop browser, uses `HttpOnly; Secure; SameSite=Lax` cookies backed by hashed tokens in PostgreSQL, supports instant revocation and role management (`agent` / `admin`), and preserves offline queues across `401` expiry.

## Decision

Use the **Telegram Login Widget** in the standard web app backed by server-side HMAC-SHA256 verification (`auth_date` TTL + constant-time signature check) and **database-backed sessions** (SHA-256 token hash, sliding 30-day expiry). Route server-side Telegram Bot API calls through a configurable EU egress proxy where regional network restrictions apply.

## Consequences

- No password storage or email verification flows; instant onboarding with optional admin approval for new agents.
- Immediate server-side session revocation and clean `401` handling without dropping locally queued offline visits.
- Standard browser access gives full PWA, IndexedDB, camera, and audio recording reliability without Telegram WebView quirks.
