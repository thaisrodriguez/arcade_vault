# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Arcade Vault: an online platform to play games and compete for the highest score. The project follows Spec Driven Design (the `/spec` and `/spec-impl` workflow), using the skills from https://github.com/Klerith/fernando-skills (installed via `npx skills@latest add Klerith/fernando-skills`). The README is written in Spanish.

The codebase is currently the untouched Create Next App scaffold (`app/layout.tsx`, `app/page.tsx`, `app/globals.css`); no game, scoring or backend code exists yet.

## Commands

- `npm run dev` — start the dev server (http://localhost:3000)
- `npm run build` — production build
- `npm run start` — serve the production build
- `npm run lint` — ESLint (flat config, `eslint-config-next` core-web-vitals + typescript)

There is no test runner configured.

## Next.js version warning

`AGENTS.md` states this Next.js (16.4.6, React 19.3) has breaking changes versus common training data. Before writing Next.js code, read the relevant guide in `node_modules/next/dist/docs/` (`01-app`, `02-pages`, `03-architecture`, `04-community`) and heed deprecation notices. `next dev` regenerates the `AGENTS.md` block, so don't bother removing it.

## Architecture notes

- App Router only (`app/`). The `@/*` path alias maps to the repo root.
- `next.config.ts` enables non-default features: `cacheComponents: true`, `partialPrefetching: true` and `experimental.agentFeedback`. `cacheComponents` changes how data fetching and caching behave in the App Router, so check the docs before adding dynamic or cached data access.
- Tailwind CSS v4 runs through Turbopack's loader (`@tailwindcss/turbopack`, configured under `turbopack.rules` for `*.css` in `next.config.ts`), not a PostCSS config; there is no `postcss.config.*`. Theme tokens live in `app/globals.css` (`@import "tailwindcss"` plus `@theme inline`), with light and dark colors driven by `prefers-color-scheme`.
- The root layout types its props with the global `LayoutProps<"/">` helper (generated route types) rather than a hand-written props type.
