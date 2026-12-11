# Quality Gates & Verification Pipeline

Every pull request and push to `main` passes an automated CI pipeline (`.github/workflows/ci.yml`) before merge or deployment.

---

## CI Gates & Thresholds

| Job              | Tools                                                                                                                                                      | Gate Criteria                                                                                                                                                                    |
| :--------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **`quality`**    | Biome 2 (`biome ci`), TypeScript (`tsc --noEmit`), Steiger, Knip, Vitest + Testing Library                                                                 | Zero lint/format errors, zero type errors (`strict` + `noUncheckedIndexedAccess`), zero FSD architectural violations, zero unused files/deps/exports, 100% passing unit tests    |
| **`e2e`**        | Playwright + `@axe-core/playwright` across 4 viewports (`360×740`, iPhone 13 `390×844`, iPad Mini, Desktop `1440×900`) and 3 locales (`/en`, `/id`, `/ru`) | Zero horizontal overflow (`scrollWidth <= innerWidth`), all mobile interactive targets `>= 44×44 px`, zero `serious`/`critical` axe accessibility violations, valid `html[lang]` |
| **`lighthouse`** | Lighthouse CI (`@lhci/cli`, mobile preset, 3 runs against production build)                                                                                | Performance `>= 0.90`, Accessibility `>= 0.95`, Best Practices `>= 0.95`, SEO `>= 0.90`                                                                                          |
| **`secrets`**    | Gitleaks                                                                                                                                                   | Zero leaked credentials, private keys, or API tokens in commit history                                                                                                           |
| **`image`**      | Docker Buildx                                                                                                                                              | Multi-stage standalone image builds cleanly; published to GHCR on `main` only                                                                                                    |
| **`deploy`**     | SSH rollout + health check (`main` only)                                                                                                                   | Container starts healthy within 60 s against `/api/health` or rolls back automatically                                                                                           |

Additional automated hygiene:

- **Local Git Hooks (`lefthook`):** Pre-commit runs `biome check --staged` and `tsc --noEmit`; `commit-msg` enforces Conventional Commits (`commitlint`).
- **Dependency Updates (`Dependabot`):** Weekly grouped updates for npm minor/patch packages, GitHub Actions, and Docker base images.
- **Static Security Analysis:** GitHub CodeQL default setup enabled on the repository.

---

## Local Commands

```bash
pnpm dev           # Start Next.js development server
pnpm check         # Run Biome, TypeScript, Steiger (FSD), Knip, and Vitest
pnpm format        # Auto-format code with Biome
pnpm test          # Run Vitest unit & component tests
pnpm build         # Create production standalone build
pnpm test:e2e      # Run Playwright responsive + accessibility suite across 4 viewports
pnpm lhci          # Run Lighthouse CI against the production build
```
