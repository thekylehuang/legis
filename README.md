# Legis

A personal reading dashboard and sync backend for KOReader.

Legis is a self-hosted reading dashboard for KOReader. Sync your books from a KOReader device and Legis brings your library, annotations, reading calendar, statistics, and cross-device reading progress together in one place.

## Features

- **Library** — Browse your books as a list or as covers, with search and sorting. Manage book covers via Open Library or manual upload, set reference page counts for consistent progress across font sizes, mark books as finished, and hide or delete entries.
- **Reading Calendar** — Explore your reading history across a monthly grid, yearly almanac, day ledger, and reading rhythm timeline grouped into sessions from per-page reading events.
- **Statistics** — View an activity heatmap, weekly reading breakdown, weekday and month-by-month duration charts, longest day, most pages in a day, and cumulative reading time.
- **Annotations** — Sync highlights, notes, and bookmarks from KOReader `.sdr` sidecar files, preserving soft-deleted annotations when removed on-device.
- **Progress Sync (KoSync)** — Implements KOReader's progress sync endpoints so KOReader's built-in Progress Sync plugin can use Legis as its sync backend across devices.
- **Search everywhere** — `Ctrl K` / `⌘ K` finds books, highlighted passages, and commands.
- **Appearance** — Dark, light, and system themes, a custom profile picture, and browser-saved library preferences. Installable to a phone's home screen.

## Keyboard

Press `?` on any page for the shortcuts that work there. The main ones:

| Key                      | Does                                             |
| ------------------------ | ------------------------------------------------ |
| `g` then `b` / `c` / `s` | Go to books, calendar, stats                     |
| `/`                      | Search the page you are on                       |
| `j` / `k`                | Next and previous book, passage, or reading day  |
| `Enter`, `u`             | Open a book, go back to the library              |
| `f`                      | Mark a book finished or unfinished               |
| `[` / `]`                | Previous and next month, week, or year           |
| `1`–`4`                  | Sections of a book                               |
| `v`, `s`, `d`            | List or covers, reverse the order, light or dark |

## KOReader Plugin

Copy `plugins/legis.koplugin` into your KOReader `plugins` directory (or download the archive from `/api/plugin/download`), open Legis in the KOReader menu, and point it at your server URL.

The plugin syncs book metadata, page statistics, annotations, and finished status on demand or automatically on suspend, power-off, and reboot — including an optional aggressive mode that temporarily turns WiFi on to sync and back off afterward. You can also upload a KOReader `statistics.sqlite3` file manually via `POST /api/upload`.

## Requirements

- Node.js 24 or later
- pnpm 12

## Getting Started

Install dependencies, build the workspace, and start the dev servers:

```sh
pnpm install
pnpm build
pnpm dev
```

`pnpm dev` starts the web app on `http://localhost:3000` and the API on `http://localhost:3001`. The Vite dev server proxies `/api` and `/syncs` to the API.

For production, build everything and start the server:

```sh
pnpm install --frozen-lockfile
pnpm build
pnpm --filter @legis/server start
```

The server runs database migrations on startup and serves both the API and the built web app from the same origin (port `3000` by default). Docker is also available:

```sh
docker compose up --build
```

or:

```sh
docker build -t legis .
docker run -p 3000:3000 -v legis-data:/app/data legis
```

Data lives in `DATA_PATH` (default: `./data` in development, `/app/data` in Docker) as SQLite databases, uploaded statistics files, book covers, and profile avatars.

Seed demo data (development only; demo user password is `password123`):

```sh
pnpm --filter @legis/server seed
```

## Configuration

Copy the example environment files if you need to change defaults:

- `apps/server/.env.example` — `HOSTNAME`, `PORT`, `DATA_PATH`, `MAX_FILE_SIZE_MB`, and optional OpenAI settings (`OPENAI_API_KEY`, `OPENAI_PROJECT_ID`, `OPENAI_ORG_ID`).
- `apps/web/.env.example` — `VITE_WEB_PORT`, `VITE_WEB_HOSTNAME`, and `VITE_WEB_API_URL` (leave empty for the standard single-origin setup).

## Project Layout

- `apps/server` — Express + Knex + `better-sqlite3` API server. Runs migrations on startup and serves the built web app in production.
- `apps/web` — SvelteKit single-page app (Svelte 5, Tailwind CSS v4), built to static files and served by the API server. The library is loaded once into `src/lib/state/library.svelte.ts`; pages read from it, and edits show there before the server confirms them. Shortcuts are registered per page with `useShortcuts`.
- `packages/common` — Shared TypeScript types and utilities used by both the server and the web app (`@legis/common`).
- `plugins/legis.koplugin` — KOReader plugin (Lua) that reads local reading stats and `.sdr` sidecar annotations and syncs them to Legis.

## Scripts & Releases

```sh
pnpm build          Build all packages
pnpm dev            Run the server and web app in development
pnpm test           Run the server test suite
pnpm check          Type-check the web app
pnpm lint           Lint with oxlint
pnpm format         Format with oxfmt
pnpm format:check   Check formatting
```

Formatting uses `oxfmt` with Tailwind CSS class sorting enabled (`.oxfmtrc.json`). CI runs build, tests, type-check, lint, and format checks on every push and pull request. Pushing a `v*` tag builds and publishes a multi-arch Docker image to GHCR.

License: MIT. See `LICENSE.md`.
