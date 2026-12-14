# AGENTS.md

## Repo State & Commands

- **Package manager**: `npm` (`package-lock.json`); dependency versions are pinned exact (released `<= 2026-11-30`).
- **Scripts**:
  - `npm run dev` — Astro dev server
  - `npm run build` — Astro static build to `dist/` (validates `src/data/menu.json` with Zod)
  - `npm run preview` — preview `dist/`
  - `npm run typecheck` — `astro check && tsc --noEmit`
  - `npm run lint` — `eslint .` (`@typescript-eslint/no-explicit-any: error`, Astro, jsx-a11y)
  - `npm run format` / `npm run format:check` — Prettier (with `prettier-plugin-astro`)
  - `npm test` — Vitest unit tests (`tests/unit/**/*.{test,spec}.ts`); single file: `npx vitest run tests/unit/<file>.test.ts`
  - `npm run test:e2e` — Playwright tests (`tests/e2e/`) against `npm run preview` on `127.0.0.1:4321`; single file: `npx playwright test tests/e2e/<file>.spec.ts`
- **npm 11 `EALLOWSCRIPTS` quirk**: user `~/.npmrc` sets `allow-scripts = ["9router"]`, which causes `npm install <pkg>` or `npx shadcn` sub-installs to fail with `EALLOWSCRIPTS`. When adding packages or running `shadcn add`, pass a temporary `npm_config_userconfig` (keeping `cache` and `prefix`) or `$env:npm_config_allow_scripts=""` for direct `npm install`.
- **Build sequence**: execute PRD §13 phases in order; run `npm run lint`, `npm run typecheck`, `npm test`, and `npm run build` at the end of every phase before committing.
- **Decisions & placeholders**: record architectural/design choices, assumptions, Playwright/Lighthouse results, and out-of-scope ideas in `DECISIONS.md`. Keep unprovided owner data (WA number, coords, QRIS, real menu/photos) explicitly listed in `DECISIONS.md` `TODO`.

## Hard Scope Boundaries

- **Static only**: deploy to Vercel (primary) or GitHub Pages (configure `site` and `base` via env). Never add a backend, database, auth, admin UI, payment gateway, order tracking, multi-language, or multi-store.
- **Reference repo (`https://github.com/pandjiSTR/Tokoku`)**: use **only for domain logic** (integer IDR pricing, Haversine × 1.3 correction factor, delivery price tiers + max radius, WhatsApp order message). Do **not** copy its Next.js, Supabase, RLS, or multi-tenant architecture.

## Stack & Toolchain Rules

- **Core stack**: Astro 5 (static output, TypeScript strict) + React 19 islands (`client:visible` / `client:idle` only; static sections like hero/info/footer must stay `.astro`) + Tailwind CSS v4 + shadcn/ui + `nanostores` (`localStorage`) + Zod (validates `src/data/menu.json` at build time) + `astro:assets` + Vitest + Playwright.
- **No guessing APIs**: verify official Astro 5 + Tailwind v4 + shadcn setup docs before installing. Install shadcn components via CLI/MCP—never copy-paste components manually.
- **Dependencies**: pin versions and avoid packages released less than 2 weeks ago. Do not add map libraries, extra state managers, or extra CSS frameworks.
- **Hydration safety**: adaptive overlays (Drawer on mobile vs Dialog on desktop; bottom/full Sheet vs right Sheet) must use an SSR-safe media query hook to avoid hydration mismatches.

## Domain, UI & Security Invariants

- **Currency**: store and compute all prices as **integer rupiah** (no decimals), formatted `Rp 15.000`, in one tested pricing module.
- **Timezone**: compute open/closed status from `openingHours` in `Asia/Jakarta` (WIB), independent of the user's device timezone.
- **Visual & Brand**: light theme only (no dark mode); use exact hex tokens from PRD §5 in Tailwind `@theme`; use green/amber (never red) for status; enforce WCAG AA `>= 4.5:1` contrast; Indonesian copy (`lang="id"`).
- **Responsive & Mobile**: design from `360px` up. Verify every UI-touching phase in Playwright at `360`, `390`, `768`, `1024`, and `1440` px with zero horizontal scroll, overlap, or text clipping.
  - Use `100dvh` (never `100vh`) and `env(safe-area-inset-bottom)` on the sticky mobile cart bar.
  - Input font size `>= 16px` (prevent iOS zoom); touch targets `>= 44×44 px`.
  - Use one consistent thin-stroke icon set (no emojis as UI icons); animate `transform`/`opacity` only and respect `prefers-reduced-motion`.
- **Cart & WhatsApp Safety**: same item with different options = distinct cart line; mark missing/unavailable `localStorage` items as unorderable. URL-encode all user input in `wa.me` links, never use `dangerouslySetInnerHTML` on user input, never transmit customer data to any server, and clear the cart only after user confirmation (provide a fallback `'Salin pesanan'` copy action).
