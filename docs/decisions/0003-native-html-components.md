# 0003. Native HTML Components

- **Status:** Accepted (supersedes earlier consideration of shadcn/ui on Base UI)
- **Date:** 2026-12-11

## Context

Field agents use diverse mid-range Android phones and iPhones on weak connections inside crowded malls. Third-party headless UI suites (Radix UI, Base UI, shadcn/ui, drawer libraries) add client JavaScript weight, custom scroll-lock bugs on iOS Safari, custom focus portals that clash with mobile virtual keyboards, and frequent major-version churn.

## Options Considered

1. **shadcn/ui on Radix UI / Base UI** — rich desktop primitives, but larger JS bundles, portal/scroll-lock quirks on iOS Safari, and extra dependency maintenance.
2. **Native HTML components in `src/shared/ui` styled with Tailwind CSS v4 + `lucide-react`** — minimal client JS, OS-native pickers and touch ergonomics, built-in keyboard/screen-reader accessibility, and predictable performance under Lighthouse mobile budgets.

## Decision

Build `src/shared/ui` exclusively on **native HTML elements** styled with Tailwind CSS v4 tokens from Figma `Tokens v2`: `<button>`, `<label>` + `<input>`, `<input inputMode="numeric">`, `<select>`, `<input type="checkbox" role="switch">`, native radio groups (`Segmented`), checkbox labels (`Chip`), `<dialog>` (`Sheet`), and `<input type="file" capture="environment">`. Use `lucide-react` as the sole icon library. Do not install Radix, Base UI, shadcn/ui, or headless widget packages.

## Consequences

- Near-zero UI runtime overhead, improving mobile Lighthouse performance and cold-load responsiveness.
- Native OS controls (select wheels, numeric keypads, rear camera capture, `<dialog>` top-layer) behave reliably on both iOS Safari and Android Chrome.
- Custom visual polish relies on clean CSS styling and semantic ARIA attributes rather than third-party widget abstractions.
