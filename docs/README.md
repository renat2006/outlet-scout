# Documentation

**Project Overview:** [English (`README.md`)](../README.md) · [Русский (`README.ru.md`)](../README.ru.md) · [Bahasa Indonesia (`README.id.md`)](../README.id.md)

## Architecture Guides

- [System Architecture](./architecture/README.md) — container topology, PostGIS data model, core request flows, and automated rollout
- [Feature-Sliced Design (FSD)](./architecture/fsd.md) — Next.js App Router integration, layer rules, slice map, and route table
- [Authentication, Sessions & Readiness](./architecture/auth.md) — Telegram OAuth redirect, local HMAC-SHA256 verification, database sessions, and liveness/readiness probes
- [UI System & Native Components](./architecture/ui.md) — zero-headless native HTML primitives, Tailwind v4 tokens, `Onest` multilingual typography, and Figma v2 link
- [Resilience & Offline Architecture](./architecture/resilience.md) — `localStorage` + IndexedDB draft/media persistence, idempotent submissions, non-blocking PostGIS GPS checks, and fault E2E scenarios
- [Quality Gates & Verification](./architecture/quality.md) — CI pipeline, 4-viewport Playwright + axe suite, Lighthouse budgets, and local scripts

## Architecture Decision Records (ADRs)

- [0001. Application Stack](./decisions/0001-stack.md)
- [0002. Feature-Sliced Design (FSD) Architecture](./decisions/0002-feature-sliced-design.md)
- [0003. Native HTML Components](./decisions/0003-native-html-components.md)
- [0004. Self-Hosted Container Deployment](./decisions/0004-self-hosted-container-deploy.md)
- [0005. Built-In Internationalization (EN / ID / RU)](./decisions/0005-i18n-en-id-ru.md)
- [0006. MapLibre GL JS and OpenFreeMap](./decisions/0006-maplibre-openfreemap.md)
- [0007. Telegram Login Widget and Database Sessions](./decisions/0007-telegram-login-db-sessions.md)
- [0008. Media Storage Port (Local Volume First, S3-Ready)](./decisions/0008-media-storage-port.md)
- [Template](./decisions/0000-template.md)
