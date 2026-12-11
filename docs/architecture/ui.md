# UI System & Native Components Policy

- **Figma Design System (v2):** [Outlet Scout — Product Design](https://www.figma.com/design/DoS7Lu6RLlwOWghldlp7B9)
- **Visual Direction:** Clean, light-only interface inspired by native mobile ergonomics and calm operational SaaS. No decorative badge clutter, no tinted bordered boxes, and no technical jargon exposed to field agents.

---

## 1. Native HTML Components Policy

All primitives in `src/shared/ui` wrap **native HTML elements** styled with Tailwind CSS v4 and CSS custom properties. We deliberately avoid Radix UI, Base UI, shadcn/ui, and third-party headless widget libraries (see [ADR-0003](../decisions/0003-native-html-components.md)).

| Component (`src/shared/ui`) | Native Underlying Element                                    | Mobile & Accessibility Benefit                                                |
| :-------------------------- | :----------------------------------------------------------- | :---------------------------------------------------------------------------- |
| `Button`                    | `<button>`                                                   | Native keyboard activation, form submission, disabled semantics               |
| `TextField`                 | `<label>` + `<input>`                                        | Native autofill, focus ring, mobile keyboard hints, `aria-describedby` errors |
| `NumberField`               | `<input inputMode="numeric" pattern="[0-9]*">`               | Forces integer keypad on iOS & Android without desktop spinner issues         |
| `Select`                    | `<select>`                                                   | Native OS picker wheel on iOS/Android, zero portal/z-index bugs               |
| `Switch`                    | `<input type="checkbox" role="switch">`                      | Native checked state, zero JS state sync bugs, full screen-reader support     |
| `Checkbox`                  | `<input type="checkbox">`                                    | Native label hit area >= 44×44 px                                             |
| `Segmented`                 | `<fieldset>` + `<input type="radio">`                        | Native arrow-key roving selection and radio group semantics                   |
| `Chip`                      | `<label>` + `<input type="checkbox">`                        | Multi-select brand/provider chips with native toggle behavior                 |
| `Sheet`                     | `<dialog>` (`showModal()`)                                   | Native top-layer rendering, `Escape` dismissal, backdrop, focus trapping      |
| `CameraInput`               | `<input type="file" accept="image/*" capture="environment">` | Launches rear camera reliably on mobile browsers                              |

**Icons:** Exclusively [`lucide-react`](https://lucide.dev/) (`24px` mobile, `20px` desktop, stroke width `1.75`). Unicode glyphs are never used as UI icons.

---

## 2. Design Tokens (`Tokens v2` -> Tailwind v4 `@theme`)

Defined in `src/app/styles/globals.css`:

| Token                    | Hex / Value | Usage                                                   |
| :----------------------- | :---------- | :------------------------------------------------------ |
| `--color-bg`             | `#FFFFFF`   | Primary surface & cards                                 |
| `--color-bg-grouped`     | `#F5F5F7`   | iOS-style grouped canvas & neutral inline notices       |
| `--color-fill`           | `#F2F2F5`   | Filled inputs, unselected chips, secondary buttons      |
| `--color-hairline`       | `#E6E6EB`   | 1px dividers between rows & sidebar separator           |
| `--color-ink`            | `#0B0B0F`   | Primary text (contrast > 18:1 on white)                 |
| `--color-ink-secondary`  | `#6B6B76`   | Secondary labels & metadata (WCAG AA compliant)         |
| `--color-ink-tertiary`   | `#9A9AA3`   | Placeholders & muted icons                              |
| `--color-accent`         | `#2453FF`   | Primary CTA, focus rings, selected states               |
| `--color-accent-pressed` | `#1A3FD6`   | Active/hover primary button state                       |
| `--color-accent-soft`    | `#EEF2FF`   | Selected chip, active sidebar item, active filter       |
| `--color-success`        | `#16A34A`   | Inline GPS nearby icon/text & sent confirmation         |
| `--color-warning`        | `#C2410C`   | Inline GPS warning, offline icon, pending approval text |
| `--color-danger`         | `#DC2626`   | Validation errors & destructive actions                 |

**Radii:** Mobile card `16px`, mobile button `14px`, mobile input `12px`, desktop card `12px`, desktop control `8px`, chip/switch `999px`.

---

## 3. Typography & Multilingual Layout Rules

- **Font family:** `Onest` loaded via `next/font/google` (`latin`, `latin-ext`, `cyrillic`), delivering consistent optical weight across **English**, **Bahasa Indonesia**, and **Russian** without font fallback jumps.
- **No text smaller than `12px`.** Mobile body and inputs are `16px` so iOS Safari never auto-zooms on focus.
- **Fluid sizing for translations:** Russian copy is ~30% longer and Indonesian copy ~25% longer than English. All containers use flexible width/wrap (`min-w-0`, `flex-wrap`, no fixed widths on translated text), and Playwright verifies zero horizontal overflow across `/en`, `/id`, and `/ru` at `360px` width.
- **Touch targets:** Every interactive control on mobile maintains a minimum `44×44 px` target (`52px` height for primary buttons and inputs), enforced automatically in Playwright tests.
