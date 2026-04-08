# Game Poster Search Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Auto-fetch game cover art from Steam when a game name is entered, with manual URL override.

**Architecture:** A new Vite middleware endpoint proxies Steam's store search API and returns the first match's portrait cover URL. The GameDetailSheet debounces name input, fetches the poster, and pre-fills the cover art field with a preview thumbnail.

**Tech Stack:** Vite middleware (Node.js), React, TypeScript, native fetch + setTimeout debounce

---

## File Map

| File | Action | Responsibility |
|------|--------|---------------|
| `rack-manager/vite.config.ts` | Modify | Add `/api/steam-search` middleware endpoint |
| `rack-manager/src/components/Games/GameDetailSheet.tsx` | Modify | Debounced search, poster preview, field reorder |

---

### Task 1: Add Steam Search API Endpoint

**Files:**
- Modify: `rack-manager/vite.config.ts:11-48` (inside `apiPlugin()`)

- [ ] **Step 1: Add the `/api/steam-search` route to the middleware**

Add a new `server.middlewares.use` call inside `configureServer`, after the existing `/api/data` middleware. This endpoint accepts a `term` query parameter, fetches from Steam's store search API, and returns the first result's cover URL.

```typescript
server.middlewares.use('/api/steam-search', async (req, res) => {
  if (req.method !== 'GET') {
    res.statusCode = 405
    res.end()
    return
  }

  const url = new URL(req.url || '', 'http://localhost')
  const term = url.searchParams.get('term')

  if (!term) {
    res.setHeader('Content-Type', 'application/json')
    res.end('null')
    return
  }

  try {
    const steamUrl = `https://store.steampowered.com/api/storesearch/?term=${encodeURIComponent(term)}&l=english&cc=US`
    const response = await fetch(steamUrl)
    const data = await response.json()

    if (!data.items || data.items.length === 0) {
      res.setHeader('Content-Type', 'application/json')
      res.end('null')
      return
    }

    const appId = data.items[0].id
    const name = data.items[0].name
    const coverUrl = `https://steamcdn-a.akamaihd.net/steam/apps/${appId}/library_600x900_2x.jpg`

    res.setHeader('Content-Type', 'application/json')
    res.end(JSON.stringify({ appId, name, coverUrl }))
  } catch {
    res.statusCode = 502
    res.end(JSON.stringify({ error: 'Steam API request failed' }))
  }
})
```

- [ ] **Step 2: Test the endpoint manually**

Run: `cd rack-manager && npx vite --host`

Then in another terminal:
```bash
curl "http://localhost:5173/api/steam-search?term=elden+ring"
```

Expected: JSON with `appId: 1245620`, `name: "ELDEN RING"`, and a `coverUrl` pointing to the Steam CDN.

Also test empty/missing term:
```bash
curl "http://localhost:5173/api/steam-search?term="
curl "http://localhost:5173/api/steam-search"
```

Expected: `null` for both.

- [ ] **Step 3: Commit**

```bash
git add rack-manager/vite.config.ts
git commit -m "feat: add /api/steam-search endpoint for game poster lookup"
```

---

### Task 2: Add Debounced Steam Search to GameDetailSheet

**Files:**
- Modify: `rack-manager/src/components/Games/GameDetailSheet.tsx`

- [ ] **Step 1: Add search state and debounced fetch logic**

Add these state variables alongside the existing state declarations (after line 30):

```typescript
const [posterLoading, setPosterLoading] = useState(false);
const [posterPreview, setPosterPreview] = useState<string | null>(null);
```

Add the debounced search effect after the existing `useEffect` blocks (after line 66):

```typescript
// Auto-fetch cover art from Steam when name changes
useEffect(() => {
  if (!editing || !name.trim()) {
    setPosterPreview(null);
    setPosterLoading(false);
    return;
  }

  // Don't search if user has manually set a cover art URL
  if (coverArt && !posterPreview) return;

  setPosterLoading(true);

  const timeout = setTimeout(async () => {
    try {
      const res = await fetch(`/api/steam-search?term=${encodeURIComponent(name.trim())}`);
      const data = await res.json();
      if (data && data.coverUrl) {
        setCoverArt(data.coverUrl);
        setPosterPreview(data.coverUrl);
      } else {
        setPosterPreview(null);
      }
    } catch {
      setPosterPreview(null);
    } finally {
      setPosterLoading(false);
    }
  }, 500);

  return () => {
    clearTimeout(timeout);
    setPosterLoading(false);
  };
// eslint-disable-next-line react-hooks/exhaustive-deps
}, [name, editing]);
```

- [ ] **Step 2: Reset poster preview when entering edit/create mode**

In the existing `useEffect` for `selectedGameId` (around line 31), add after `setEditing(false)`:

```typescript
setPosterPreview(g.coverArt || null);
```

In the existing `useEffect` for `creatingGame` (around line 52), add after `setEditing(true)`:

```typescript
setPosterPreview(null);
```

- [ ] **Step 3: Replace the Cover Art URL field with preview + override**

In the editing form JSX, replace the existing cover art URL input line:

```html
<div><label className={labelCls}>Cover Art URL</label><input value={coverArt} onChange={(e) => setCoverArt(e.target.value)} placeholder="https://..." className={inputCls} /></div>
```

With the poster preview and URL override field:

```tsx
{/* Poster preview */}
{posterLoading && (
  <div className="h-24 rounded-lg bg-bg-secondary flex items-center justify-center">
    <span className="text-[11px] text-text-muted animate-pulse">Searching Steam...</span>
  </div>
)}
{!posterLoading && posterPreview && (
  <div className="rounded-lg overflow-hidden bg-bg-secondary">
    <img src={posterPreview} alt="Cover art preview" className="w-full aspect-[2/3] object-cover" />
  </div>
)}

{/* Cover art URL (manual override) */}
<div>
  <label className={labelCls}>Cover Art URL</label>
  <input
    value={coverArt}
    onChange={(e) => {
      setCoverArt(e.target.value);
      setPosterPreview(e.target.value || null);
    }}
    placeholder="Auto-filled from Steam, or paste URL"
    className={inputCls}
  />
</div>
```

- [ ] **Step 4: Verify in the browser**

Run: `cd rack-manager && npx vite --host`

Test the following scenarios:
1. Click "+ Add Game", type "Elden Ring" -- after 500ms, poster preview should appear and URL field should auto-fill
2. Clear the URL field manually -- preview disappears, gradient fallback applies
3. Paste a custom URL in the URL field -- preview updates to show the custom image
4. Type a nonsense name like "xyzxyzxyz" -- no preview, URL stays empty
5. Edit an existing game with cover art -- preview shows existing art, changing the name triggers a new search

- [ ] **Step 5: Commit**

```bash
git add rack-manager/src/components/Games/GameDetailSheet.tsx
git commit -m "feat: auto-fetch game posters from Steam on name input"
```
