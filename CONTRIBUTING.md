# Contributing to Outlet Scout

## Workflow

1. Create a focused branch from `main` using a descriptive prefix (`feat/`, `fix/`, `docs/`, `ci/`, `refactor/`).
2. Follow [Conventional Commits](https://www.conventionalcommits.org/) (`feat:`, `fix:`, `docs:`, `ci:`, `chore:`, `refactor:`, `test:`).
3. Keep pull requests small and single-purpose.
4. Ensure all local checks pass before opening a PR:

   ```bash
   pnpm check
   pnpm build
   ```
5. Open a pull request against `main` and wait for all required CI checks (`quality`, `secrets`, `e2e`, `lighthouse`, `image`) to pass before merging with rebase.

## Engineering Rules

- **Feature-Sliced Design:** Place code in the proper FSD layer (`src/shared`, `src/entities`, `src/features`, `src/widgets`, `src/pages`) and expose slice APIs via `index.ts`. Root `app/` contains thin Next.js route files only.
- **Native HTML Components:** Build primitives in `src/shared/ui` on native HTML elements styled with Tailwind CSS v4 and `lucide-react`. Do not add Radix, Base UI, or shadcn/ui dependencies.
- **Multilingual Safety:** Every user-facing string belongs in `messages/{en,id,ru}.json`. Never hardcode fixed widths on translated text.
- **Public Repository Hygiene:** Never commit real environment values, API keys, server IPs, hostnames, or private infrastructure details. `.env.example` holds placeholders only.
- **Comments:** Write clear self-documenting code; use comments only to explain non-obvious _why_ decisions.
