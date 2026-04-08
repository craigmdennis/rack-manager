# Game Poster Search Design

Auto-fetch game cover art from Steam when a game name is entered.

## Overview

When a user types a game name in create or edit mode, the app automatically searches Steam for the game and sets the cover art URL using Steam's predictable CDN pattern for portrait library images (600x900).

## Data Flow

1. User types game name in the Name field
2. After 500ms debounce, client sends `GET /api/steam-search?term=<name>`
3. Vite middleware proxies the request to `store.steampowered.com/api/storesearch`
4. Server returns the first match's app ID
5. Client constructs cover URL: `steamcdn-a.akamaihd.net/steam/apps/<APP_ID>/library_600x900_2x.jpg`
6. Cover art state is set and a preview thumbnail appears

## Server Endpoint

### `GET /api/steam-search?term=<query>`

Added to Vite middleware in `vite.config.ts`, alongside the existing `/api/data` endpoint.

**Request:** Query parameter `term` (URL-encoded game name).

**Response:** JSON object or null.

```json
{
  "appId": 1245620,
  "name": "ELDEN RING",
  "coverUrl": "https://steamcdn-a.akamaihd.net/steam/apps/1245620/library_600x900_2x.jpg"
}
```

Returns `null` (as JSON) if no results found.

## UI Changes (GameDetailSheet)

### Edit/Create Mode

- **Name field**: unchanged, but `onChange` triggers debounced Steam search
- **Poster preview**: appears below the name field when a cover URL is set. Shows a small thumbnail with a loading state while the search is in progress
- **Cover Art URL field**: positioned below the preview, pre-filled with the auto-fetched URL. User can clear or overwrite it manually at any time
- If search returns no results, the URL field remains empty and the gradient fallback applies on the game card

### View Mode

No changes. Existing cover art display continues to work.

## What Stays the Same

- `Game` type in `types/index.ts` -- `coverArt` remains `string | null`
- `GameCard` component -- already handles URL images and gradient fallback
- No new npm dependencies (uses native `fetch` and `setTimeout` for debounce)

## Files to Change

| File | Change |
|------|--------|
| `vite.config.ts` | Add `/api/steam-search` proxy endpoint |
| `src/components/Games/GameDetailSheet.tsx` | Debounced search on name change, poster preview, field reorder |
