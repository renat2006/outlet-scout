# 0005. Built-In Internationalization (EN / ID / RU)

- **Status:** Accepted
- **Date:** 2026-12-11

## Context

Outlet Scout pilots in Jakarta, Indonesia (local field scouts speak Bahasa Indonesia), serves international stakeholders (English), and is demonstrated to Russian-speaking reviewers. Retrofitting i18n after screens are built leads to hardcoded strings and broken mobile layouts when translations expand by 25–30%.

## Options Considered

1. **English-only MVP, add i18n later** — faster first day, painful rewrite and layout regressions when adding Cyrillic and Indonesian copy.
2. **Day-one `next-intl` with `/en`, `/id`, `/ru` locale routes and `Onest` typography** — clean URL-based routing, `Accept-Language` detection, shared optical weight across Cyrillic and Latin scripts, and automated multi-locale responsive checks in Playwright.

## Decision

Support **English (`en`, default)**, **Bahasa Indonesia (`id`)**, and **Russian (`ru`)** from the initial scaffold via `next-intl` route prefixes (`/en`, `/id`, `/ru`), `Onest` (`latin`, `latin-ext`, `cyrillic`), and fluid `auto-layout` / CSS wrapping verified across all three locales in CI.

## Consequences

- Every UI string is placed in `messages/{en,id,ru}.json` from day one, keeping the codebase clean and demo-ready in any of the three languages.
- Playwright responsive tests verify zero horizontal overflow and valid `html[lang]` on `/en`, `/id`, and `/ru` on every PR.
