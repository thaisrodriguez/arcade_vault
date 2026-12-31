# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Arcade Vault: an online platform to play games and compete for the highest score. The project follows Spec Driven Design (the `/spec` and `/spec-impl` workflow), using the skills from https://github.com/Klerith/fernando-skills (installed via `npx skills@latest add Klerith/fernando-skills`). The README is written in Spanish.

## SKILLS

Always use /frontend-design to design the user interfaces.

- `/add-game` writes the spec for a new game (spec only, no code).
- `/game-jam <theme>` picks one game from `referencias/to-do.md` and gets 3 draft specs for it, written in parallel by the `game-jam` agent. `/game-jam elegir <game-id> <a|b|c>` turns the chosen one into a numbered spec.

## Agents

- `game-planner` (`.claude/agents/game-planner.md`) decides which game to add next, before `/add-game`. It keeps the suggestions and their status in `referencias/to-do.md`, and its history in `.claude/agent-memory/game-planner/`.
- `game-jam` (`.claude/agents/game-jam.md`) writes one draft spec for a given game, theme and approach. Launch it through `/game-jam`, not on its own.
- `skin-designer` (`.claude/agents/skin-designer.md`) implements the `neon`, `retro` and `classic` skins, readable in dark mode, for the one game Thais names. Always pass each agent a single game, never all of them. For several games, launch one agent per game in parallel, never two on the same game. If the shared base (`app/_games/skins.ts`) does not exist yet, finish one game first. `referencias/game-skins.md` tracks which games already have skins.
- `mobile-porter` (`.claude/agents/mobile-porter.md`) reviews and adapts one screen for phone and tablet without hurting desktop, following SPEC 10. Pass it a single target: a game id, a route or the nav. For several, launch one agent per target, never two on the same one. `referencias/mobile-review.md` tracks the state of each screen.

## Next.js version warning

`AGENTS.md` states this Next.js (16.4.6, React 19.3) has breaking changes versus common training data. Before writing Next.js code, read the relevant guide in `node_modules/next/dist/docs/` (`01-app`, `02-pages`, `03-architecture`, `04-community`) and heed deprecation notices. `next dev` regenerates the `AGENTS.md` block, so don't bother removing it.

## Architecture notes

- App Router only (`app/`). The `@/*` path alias maps to the repo root.
- `next.config.ts` enables non-default features: `cacheComponents: true`, `partialPrefetching: true` and `experimental.agentFeedback`. `cacheComponents` changes how data fetching and caching behave in the App Router, so check the docs before adding dynamic or cached data access.
- Tailwind CSS v4 runs through Turbopack's loader (`@tailwindcss/turbopack`, configured under `turbopack.rules` for `*.css` in `next.config.ts`), not a PostCSS config; there is no `postcss.config.*`. Theme tokens live in `app/globals.css` (`@import "tailwindcss"` plus `@theme inline`) (dark theme only).
- The root layout types its props with the global `LayoutProps<"/">` helper (generated route types) rather than a hand-written props type.
- `proxy.ts` (root) refreshes the Supabase session on each request.
- Besides Next.js, the app uses Supabase (auth, game catalog, scores) and Resend (contact form). The UI is written in Spanish.

## Commands

- `npm run dev` — development server
- `npm run build` — production build
- `npm run lint` — ESLint
- `node scripts/mobile-check.mjs <game id | /route>` — checks a screen on phone, tablet and desktop sizes in headless Chrome (needs the app running)

There is no test runner configured. Environment variables are documented in `.env.example` (copy to `.env.local`).

A `PostToolUse` hook (`.claude/hooks/format-and-lint.sh`) runs Prettier and `eslint --fix` on every file written or edited, except under `referencias/`.

## Structure

### Routes (`app/`)

- `layout.tsx` — root layout (Press Start 2P, JetBrains Mono and Courier Prime fonts, global CSS, `Nav`, footer)
- `page.tsx` — home / landing
- `about/` — about + contact form; `actions.ts` is the Resend-backed Server Action
- `auth/` — Supabase auth page
- `games/` — games library (`app/_components/library.tsx`, component `Library`)
- `games/[id]/` — dynamic game detail, with the nested `jugar/` (play) route. There are no per-game routes: all games share this one. See `referencias/implemented-games.md` when you need to check which games are implemented (arkanoid, asteroids, snake, tetris...).
- `salon/` — hall of fame / leaderboards

### Shared code

- `app/_components/` — UI components (`nav.tsx`, `game-player.tsx`, `library.tsx`, `hall-of-fame.tsx`, etc.)
- `app/_games/` — one folder per game (`engine.ts`, `entities.ts`, `view.tsx`), plus `registry.ts` (`PLAYABLE_GAMES`, `GAME_META`) and `types.ts` (the `GameInstance` contract and `TouchControls`)
- `app/_lib/` — `queries.ts` (server reads), `session.ts` (client user and `saveScore`), `data.ts` (types and formatters), `contact.ts`, `use-reveal.ts` (scroll-reveal animations)
- `app/_lib/supabase/` — `client.ts` (browser), `server.ts` (session-aware server code), `public.ts` (public reads without cookies), `proxy.ts`, `database.types.ts`
- `supabase/migrations/` — database schema and game catalog rows
- `public/games/<id>/` — game sprite sheets and assets

### Specs

`specs/` holds the spec-driven design history (01 → 09): MVP screens, home, about + contact, Supabase auth, the games, and the shared games-table/leaderboard schema. `specs/game-jam/<game-id>/` holds competing game jam drafts; only numbered specs get implemented.

`referencias/` holds source material (design templates, original games, assets). Don't modify it, except `implemented-games.md` and `to-do.md` (maintained by `game-planner`), `game-skins.md` (maintained by `skin-designer`) and `mobile-review.md` (maintained by `mobile-porter`).

## Conventions

- Server Components by default; add `"use client"` only when needed (game canvases, player, interactive forms).
- New routes: folder under `app/` with `page.tsx`.
- Shared UI goes in `app/_components/`; game logic stays in `app/_games/<name>/`.
- Supabase: use `public.ts` inside `"use cache"` functions and `generateStaticParams`, `server.ts` for session-dependent reads, `client.ts` in client components.
- Uncached reads (scores, stats, session) must be rendered inside `<Suspense>`.
- Touch controls (SPEC 10): one shared gamepad (`touch-gamepad.tsx`) serves every game on touch devices by sending keyboard events to `window`, so engines only handle the keyboard. Each game declares its keys in the required `touch` field of `GAME_META`. Never build per-game touch UI.
- New games follow the existing pattern: spec in `specs/` (via `/add-game`), engine and view in `app/_games/<name>/`, entry in `registry.ts` (including `touch`), catalog row through a migration in `supabase/migrations/`, and an update to `referencias/implemented-games.md`. There is no new route, and scores are saved by the shared player through `saveScore`.
