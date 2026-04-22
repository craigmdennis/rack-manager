# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Rack Manager is a visual rack builder app for managing rack-mounted equipment (servers, networking gear, components, games). Built with Vite + React 19 + TypeScript + Tailwind CSS 4.

- App lives in `rack-manager/` — all commands run from that directory
- Design spec in `docs/superpowers/specs/2026-03-27-rack-manager-app-design.md`
- Inspiration screenshots in `inspiration/`

## Commands

All commands run from `rack-manager/`:

```bash
npm run dev          # Start dev server (Vite, host: true)
npm run build        # TypeScript check + Vite build
npm run lint         # ESLint
npm run test         # Vitest (run once)
npm run test:watch   # Vitest (watch mode)
npx vitest run src/lib/rack-preview.test.ts  # Single test file
```

## Architecture

### Stack
React 19, TypeScript, Tailwind CSS 4, Zustand (state), Radix UI (primitives), @dnd-kit/react (drag-drop)

### Data Flow
Zustand store (`src/store/store.ts`) is the single source of truth. Components subscribe directly via `useStore()` — minimal prop drilling. State is normalized: rack, devices, games, components stored as flat Maps by ID.

**Persistence**: localStorage (primary, immediate) + fire-and-forget POST to `/api/data` (server sync). The `/api/data` endpoint is a Vite plugin in `vite.config.ts` that reads/writes `data/rack-data.json`. Initial data bootstraps from `src/data/initial-data.json`.

### Data Model Relationships
- `Rack.slots[]` → `Device.id` (with U position)
- `Device` (type='system') optionally has `SystemInfo` (user, status)
- `Component.systemId` → `Device.id` (many:1, nullable = unassigned)
- `Game.systemIds[]` → `Device.id` (many:many)

### Three-Tab UI
1. **Rack View** — 2D rack visualization with drag-drop reordering. Devices positioned by U-space with gap segments between them (`src/lib/rack-preview.ts` computes segments).
2. **Games View** — Card grid with system assignments and hardware requirements.
3. **Components View** — Kanban board grouped by system with drag-drop between columns.

Each tab has an associated detail sheet (right panel) for editing/creating.

### SVG Device Templates
`src/components/SVG/` renders product-specific front-panel SVGs:
- `matcher.ts` — regex patterns match `device.productName` to a template type
- `generator.tsx` — selects the correct template component
- `templates/` — individual SVG components per device model
- Fallback generic template when no match

### Key Patterns
- **Rack segments**: `getRackSegments()` converts flat slots into `{type:'device'}` and `{type:'gap'}` segments for rendering
- **Data migration**: Store auto-migrates old schemas (nested components → top-level records, `systemIds[]` → single `systemId`)
- **Manual drag overlay**: Custom fixed-position overlay using `getBoundingClientRect()` + `pointermove` instead of dnd-kit's `DragOverlay` (fixes scroll/transform issues)

## Rules

- When asked to investigate or debug, ONLY investigate and report findings. Do NOT make code changes until explicitly asked.
- When asked a question, answer the question. Do NOT infer an action or make changes — just answer.
- Before making any code changes, read `rack-manager/BUGS.md` to avoid reintroducing previously fixed issues.
- After fixing a bug, append it to `rack-manager/BUGS.md` using the existing format: `### Title`, then `- **Problem:**`, `- **Fix:**`, `- **Key files:**`.

## Blog content capture

This project is tracked for a portfolio blog post. Throughout sessions, maintain `blog/notes.md`.

Log:
- Key decisions and the reasoning behind them (especially where you rejected the obvious approach)
- Problems that came up in real testing and how they were fixed
- Moments where the plan changed mid-build and why
- Anything surprising or counterintuitive

One to three sentences per entry. Raw observations only — the `blog-post` skill turns them into prose.

Blog posts, images, and drafts go in `blog/`. This folder is gitignored — nothing in it is committed to the repo.
