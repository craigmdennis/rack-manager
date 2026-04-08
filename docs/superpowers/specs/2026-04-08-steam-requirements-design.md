# Steam System Requirements

## Overview

Pull minimum and recommended system requirements from Steam and display them as rendered HTML in the game detail sheet. Replace the existing structured `GameRequirements` fields with raw Steam HTML storage. Backfill existing games on first run.

## Data Model Changes

### Remove

- `GameRequirements` interface (minGpu, recGpu, minCpu, recCpu, minRam, recRam)
- `requirements` field on `Game`

### Add to `Game`

```typescript
steamAppId: number | null;
requirementsHtml: {
  minimum: string | null;
  recommended: string | null;
} | null;
```

`steamAppId` is stored so future lookups can skip the search step and go directly to `appdetails`.

### Migration

On store load, migrate old `requirements` field to `requirementsHtml: null`. The old structured data was mostly empty so no loss. Remove `requirements` from the type definition.

## API Changes

### Modify `/api/steam-search`

Currently returns `{ appId, name, coverUrl }`. After finding a match via `storesearch`, make a second call to `https://store.steampowered.com/api/appdetails?appids={appId}` and extract `pc_requirements.minimum` and `pc_requirements.recommended` (both HTML strings).

New response shape:

```json
{
  "appId": 1091500,
  "name": "Cyberpunk 2077",
  "coverUrl": "https://steamcdn-a.akamaihd.net/steam/apps/1091500/library_600x900_2x.jpg",
  "requirementsHtml": {
    "minimum": "<ul>...</ul>",
    "recommended": "<ul>...</ul>"
  }
}
```

### New `/api/steam-backfill`

Accepts POST with a list of games:

```json
[
  { "id": "cyberpunk-2077", "name": "Cyberpunk 2077", "steamAppId": null },
  { "id": "warzone", "name": "Call of Duty: Warzone", "steamAppId": null }
]
```

For each game:
1. If `steamAppId` is set, call `appdetails` directly
2. Otherwise, search by name via `storesearch`, take first result
3. Return `appId` + `requirementsHtml` for each

Response:

```json
[
  {
    "id": "cyberpunk-2077",
    "steamAppId": 1091500,
    "requirementsHtml": { "minimum": "...", "recommended": "..." }
  }
]
```

Games that fail lookup are omitted from the response (client leaves them as null).

## UI Changes

### GameDetailSheet (view mode)

- Remove structured min/rec GPU/CPU/RAM display
- Render Steam HTML in a styled container
- Sanitize HTML with DOMPurify before rendering to prevent XSS from untrusted Steam content
- Show "No requirements available" when null
- Display both minimum and recommended sections with headings

### GameDetailSheet (edit mode)

- Remove the six requirement form fields (minGpu, recGpu, minCpu, recCpu, minRam, recRam)
- Requirements are no longer manually editable -- they come from Steam
- The existing Steam name search now also saves `steamAppId` and `requirementsHtml` alongside cover art

### GameFormDialog

- Same changes as GameDetailSheet edit mode -- remove requirement form fields

## Backfill Flow

On app startup, check if any games have `requirementsHtml === null` and a non-empty `name`. If so, collect them and POST to `/api/steam-backfill`. Update each game in the store with the returned data. This runs once silently -- no UI indicator needed.

## Security

Steam returns HTML like `<ul><li><strong>Minimum:</strong>...`. This HTML is untrusted external content and must be sanitized before rendering. Use DOMPurify to strip scripts, event handlers, and dangerous tags before passing to `dangerouslySetInnerHTML`. This is critical -- never render unsanitized external HTML.

## Dependencies

- `dompurify` (+ `@types/dompurify` for TypeScript)
