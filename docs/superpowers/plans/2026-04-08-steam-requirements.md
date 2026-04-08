# Steam System Requirements Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace manual game requirement fields with auto-fetched Steam HTML requirements, backfill existing games, and render the raw HTML in the detail sheet.

**Architecture:** Extend the existing Steam search endpoint to also fetch app details (requirements HTML). Add a new backfill endpoint that processes multiple games. Remove structured `GameRequirements` in favor of raw HTML storage. Remove `AggregatedRequirements` component since it depends on structured requirement fields that no longer exist.

**Tech Stack:** React 19, TypeScript, Vite server middleware, DOMPurify, Steam Store API

**Security Note:** All Steam HTML is sanitized with DOMPurify before rendering to prevent XSS. The `dangerouslySetInnerHTML` usage in this plan is always paired with `DOMPurify.sanitize()` -- never raw.

---

## File Structure

| Action | File | Responsibility |
|--------|------|----------------|
| Modify | `src/types/index.ts` | Remove `GameRequirements`, update `Game` interface |
| Modify | `vite.config.ts` | Extend steam-search, add steam-backfill endpoint |
| Modify | `src/store/store.ts` | Migration + backfill action |
| Modify | `src/components/Games/GameDetailSheet.tsx` | Render sanitized Steam HTML, remove form fields |
| Modify | `src/components/Games/GameFormDialog.tsx` | Remove requirement form fields |
| Modify | `src/components/Games/GameForm.tsx` | Remove requirement form fields |
| Remove | `src/components/Detail/AggregatedRequirements.tsx` | No longer has data source |
| Modify | `src/components/Detail/SystemTab.tsx` | Remove AggregatedRequirements import/usage |
| Install | `dompurify`, `@types/dompurify` | HTML sanitization |

---

### Task 1: Install DOMPurify

**Files:**
- Modify: `rack-manager/package.json`

- [ ] **Step 1: Install dompurify and types**

Run from `rack-manager/`:
```bash
npm install dompurify
npm install -D @types/dompurify
```

- [ ] **Step 2: Verify installation**

Run: `npm ls dompurify`
Expected: `dompurify@X.X.X`

- [ ] **Step 3: Commit**

```bash
git add package.json package-lock.json
git commit -m "chore: add dompurify for Steam HTML sanitization"
```

---

### Task 2: Update Type Definitions

**Files:**
- Modify: `src/types/index.ts:27-44`

- [ ] **Step 1: Replace GameRequirements and Game interfaces**

In `src/types/index.ts`, remove the `GameRequirements` interface (lines 27-34) and update the `Game` interface (lines 36-44). Replace them with:

```typescript
export interface Game {
  id: string;
  name: string;
  coverArt: string | null;
  steamAppId: number | null;
  resolution: string;
  storageGb: number | null;
  requirementsHtml: {
    minimum: string | null;
    recommended: string | null;
  } | null;
  systemIds: string[];
}
```

Also remove `RequirementStatus` and `AggregatedRequirement` types (lines 63-70) since they are no longer needed:

```typescript
// DELETE these lines:
export type RequirementStatus = 'green' | 'amber' | 'red' | 'grey';

export interface AggregatedRequirement {
  label: string;
  target: string;
  actual: string;
  status: RequirementStatus;
}
```

- [ ] **Step 2: Verify types compile**

Run from `rack-manager/`:
```bash
npx tsc --noEmit 2>&1 | head -20
```
Expected: Type errors in files that still reference old types (store, components). This is expected -- we fix those in subsequent tasks.

- [ ] **Step 3: Commit**

```bash
git add src/types/index.ts
git commit -m "feat: replace GameRequirements with Steam HTML fields on Game type"
```

---

### Task 3: Remove AggregatedRequirements Component

**Files:**
- Delete: `src/components/Detail/AggregatedRequirements.tsx`
- Modify: `src/components/Detail/SystemTab.tsx:3,41`

- [ ] **Step 1: Remove the AggregatedRequirements import and usage from SystemTab**

In `src/components/Detail/SystemTab.tsx`, remove line 3:
```typescript
import { AggregatedRequirements } from './AggregatedRequirements';
```

And remove line 41:
```typescript
      <AggregatedRequirements deviceId={deviceId} />
```

- [ ] **Step 2: Delete AggregatedRequirements.tsx**

```bash
rm src/components/Detail/AggregatedRequirements.tsx
```

- [ ] **Step 3: Commit**

```bash
git add src/components/Detail/SystemTab.tsx
git rm src/components/Detail/AggregatedRequirements.tsx
git commit -m "refactor: remove AggregatedRequirements (no longer has structured data source)"
```

---

### Task 4: Extend Steam Search API Endpoint

**Files:**
- Modify: `vite.config.ts:48-92`

- [ ] **Step 1: Add a helper function to fetch app details**

Add this function before the `apiPlugin()` function in `vite.config.ts` (before line 11):

```typescript
async function fetchSteamRequirements(appId: number): Promise<{ minimum: string | null; recommended: string | null }> {
  try {
    const res = await fetch(`https://store.steampowered.com/api/appdetails?appids=${appId}`)
    if (!res.ok) return { minimum: null, recommended: null }
    const data = await res.json() as Record<string, { success: boolean; data?: { pc_requirements?: { minimum?: string; recommended?: string } | unknown[] } }>
    const appData = data[String(appId)]
    if (!appData?.success || !appData.data?.pc_requirements) return { minimum: null, recommended: null }
    // Steam returns an empty array when there are no PC requirements
    if (Array.isArray(appData.data.pc_requirements)) return { minimum: null, recommended: null }
    const reqs = appData.data.pc_requirements
    return {
      minimum: reqs.minimum || null,
      recommended: reqs.recommended || null,
    }
  } catch {
    return { minimum: null, recommended: null }
  }
}
```

- [ ] **Step 2: Update the steam-search handler to include requirements**

In the `/api/steam-search` handler, after line 84 (`const coverUrl = ...`), add a call to fetch requirements and include them in the response. Replace lines 86-87:

```typescript
          const requirementsHtml = await fetchSteamRequirements(appId)

          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify({ appId, name, coverUrl, requirementsHtml }))
```

- [ ] **Step 3: Add the steam-backfill endpoint**

Add a new middleware handler after the `/api/steam-search` handler (after its closing `})` on line 92). Add it before the closing of the `configureServer` block:

```typescript
      server.middlewares.use('/api/steam-backfill', async (req, res) => {
        if (req.method !== 'POST') {
          res.statusCode = 405
          res.end()
          return
        }

        let body = ''
        req.on('data', (chunk: Buffer) => { body += chunk.toString() })
        req.on('end', async () => {
          try {
            const games = JSON.parse(body) as { id: string; name: string; steamAppId: number | null }[]
            const results: { id: string; steamAppId: number; requirementsHtml: { minimum: string | null; recommended: string | null } }[] = []

            for (const game of games) {
              try {
                let appId = game.steamAppId

                if (!appId) {
                  const searchUrl = `https://store.steampowered.com/api/storesearch/?term=${encodeURIComponent(game.name)}&l=english&cc=US`
                  const searchRes = await fetch(searchUrl)
                  if (!searchRes.ok) continue
                  const searchData = await searchRes.json() as { items?: { id: number }[] }
                  if (!searchData.items || searchData.items.length === 0) continue
                  appId = searchData.items[0].id
                }

                const requirementsHtml = await fetchSteamRequirements(appId)
                results.push({ id: game.id, steamAppId: appId, requirementsHtml })
              } catch {
                // Skip failed games
              }
            }

            res.setHeader('Content-Type', 'application/json')
            res.end(JSON.stringify(results))
          } catch {
            res.statusCode = 400
            res.end(JSON.stringify({ error: 'Invalid request body' }))
          }
        })
      })
```

- [ ] **Step 4: Verify the dev server starts**

Run from `rack-manager/`:
```bash
npm run dev
```
Expected: Server starts without errors.

- [ ] **Step 5: Commit**

```bash
git add vite.config.ts
git commit -m "feat: extend steam-search with requirements, add steam-backfill endpoint"
```

---

### Task 5: Update Store -- Migration and Backfill

**Files:**
- Modify: `src/store/store.ts`

- [ ] **Step 1: Add game data migration in migrateData()**

At the end of the `migrateData` function (before the final `return` on line 126), add a migration pass for game requirements:

```typescript
  // Migrate games: convert old structured requirements to new requirementsHtml format
  const migratedGames: Record<string, Game> = {};
  for (const [id, game] of Object.entries(data.games)) {
    const g = game as Record<string, unknown>;
    if ('requirements' in g && !('requirementsHtml' in g)) {
      const { requirements: _, ...rest } = g;
      migratedGames[id] = {
        ...rest,
        steamAppId: (g.steamAppId as number) ?? null,
        requirementsHtml: null,
      } as Game;
    } else {
      migratedGames[id] = {
        ...game,
        steamAppId: game.steamAppId ?? null,
        requirementsHtml: game.requirementsHtml ?? null,
      };
    }
  }
```

Then update the return statement to use `migratedGames`:

```typescript
  return { rack: data.rack, devices, games: migratedGames, components: migratedComponents };
```

- [ ] **Step 2: Add backfillSteamRequirements action to the store interface**

Add to the `AppStore` interface (after `syncFromServer` around line 220):

```typescript
  backfillSteamRequirements: () => Promise<void>;
```

- [ ] **Step 3: Implement backfillSteamRequirements**

Add the implementation in the store creation (after `syncFromServer` around line 502):

```typescript
    backfillSteamRequirements: async () => {
      const { games } = get();
      const gamesToBackfill = Object.values(games).filter(
        (g) => g.requirementsHtml === null && g.name.trim()
      );
      if (gamesToBackfill.length === 0) return;

      try {
        const res = await fetch('/api/steam-backfill', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(
            gamesToBackfill.map((g) => ({ id: g.id, name: g.name, steamAppId: g.steamAppId }))
          ),
        });
        if (!res.ok) return;
        const results = await res.json() as { id: string; steamAppId: number; requirementsHtml: { minimum: string | null; recommended: string | null } }[];

        set((state) => {
          const updatedGames = { ...state.games };
          for (const result of results) {
            const existing = updatedGames[result.id];
            if (existing) {
              updatedGames[result.id] = {
                ...existing,
                steamAppId: result.steamAppId,
                requirementsHtml: result.requirementsHtml,
              };
            }
          }
          const next = { ...state, games: updatedGames };
          saveData({ rack: next.rack, devices: next.devices, games: next.games, components: next.components });
          return { games: updatedGames };
        });
      } catch {
        // Backfill failed silently
      }
    },
```

- [ ] **Step 4: Trigger backfill on startup**

In the store creation, after the `loadFromServer` call (around lines 227-231), add the backfill trigger:

```typescript
  // Hydrate from server on startup
  loadFromServer().then((serverData) => {
    if (serverData) {
      set({ ...serverData });
    }
  }).then(() => {
    // Backfill Steam requirements for games that don't have them yet
    get().backfillSteamRequirements();
  });
```

Note: chain the `.then()` so backfill runs after server hydration is complete.

- [ ] **Step 5: Update the Game import if needed**

Ensure `Game` is imported in the store's import line (line 2). It should already be there.

- [ ] **Step 6: Verify types compile**

Run from `rack-manager/`:
```bash
npx tsc --noEmit 2>&1 | head -20
```
Expected: Errors may remain in component files (GameDetailSheet, GameFormDialog, GameForm) -- those are fixed next.

- [ ] **Step 7: Commit**

```bash
git add src/store/store.ts
git commit -m "feat: add game data migration and Steam backfill on startup"
```

---

### Task 6: Update GameDetailSheet -- Sanitized Steam HTML Rendering

**Files:**
- Modify: `src/components/Games/GameDetailSheet.tsx`

- [ ] **Step 1: Add DOMPurify import**

Add at the top of the file (after the existing imports):

```typescript
import DOMPurify from 'dompurify';
```

- [ ] **Step 2: Remove requirement state variables**

Remove these state declarations (lines 24-29):

```typescript
  const [minGpu, setMinGpu] = useState('');
  const [recGpu, setRecGpu] = useState('');
  const [minCpu, setMinCpu] = useState('');
  const [recCpu, setRecCpu] = useState('');
  const [minRam, setMinRam] = useState('');
  const [recRam, setRecRam] = useState('');
```

And add state for Steam data:

```typescript
  const [steamAppId, setSteamAppId] = useState<number | null>(null);
  const [requirementsHtml, setRequirementsHtml] = useState<{ minimum: string | null; recommended: string | null } | null>(null);
```

- [ ] **Step 3: Update the selectedGameId effect**

In the `useEffect` for `selectedGameId` (lines 33-52), remove the requirement field setters (lines 41-46):

```typescript
        setMinGpu(g.requirements.minGpu);
        setRecGpu(g.requirements.recGpu);
        setMinCpu(g.requirements.minCpu);
        setRecCpu(g.requirements.recCpu);
        setMinRam(g.requirements.minRam?.toString() || '');
        setRecRam(g.requirements.recRam?.toString() || '');
```

And replace with:

```typescript
        setSteamAppId(g.steamAppId);
        setRequirementsHtml(g.requirementsHtml);
```

- [ ] **Step 4: Update the creatingGame effect**

In the `useEffect` for `creatingGame` (lines 54-70), remove the requirement resets (lines 62-67):

```typescript
      setMinGpu('');
      setRecGpu('');
      setMinCpu('');
      setRecCpu('');
      setMinRam('');
      setRecRam('');
```

And replace with:

```typescript
      setSteamAppId(null);
      setRequirementsHtml(null);
```

- [ ] **Step 5: Update the Steam auto-fetch effect to capture requirements**

In the Steam fetch `useEffect` (lines 72-113), update the success branch (around lines 90-95). Replace:

```typescript
        if (data && data.coverUrl) {
          setCoverArt(data.coverUrl);
          setPosterPreview(data.coverUrl);
        } else {
          setPosterPreview(null);
        }
```

With:

```typescript
        if (data && data.coverUrl) {
          setCoverArt(data.coverUrl);
          setPosterPreview(data.coverUrl);
          setSteamAppId(data.appId ?? null);
          setRequirementsHtml(data.requirementsHtml ?? null);
        } else {
          setPosterPreview(null);
        }
```

- [ ] **Step 6: Update handleSave to use new fields**

In `handleSave()` (lines 115-142), replace the `gameData` object:

```typescript
    const gameData = {
      name: name.trim(),
      coverArt: coverArt.trim() || null,
      steamAppId,
      resolution,
      storageGb: storageGb ? parseInt(storageGb, 10) : null,
      requirementsHtml,
    };
```

- [ ] **Step 7: Remove requirement form fields from edit mode**

In the edit mode JSX, remove the "Requirements" header and the six input fields (lines 249-261):

```tsx
                      <div className="text-[10px] uppercase tracking-widest text-text-muted mt-1">Requirements</div>
                      <div className="flex gap-2">
                        <div className="flex-1"><label className={labelCls}>Min GPU</label><input value={minGpu} onChange={(e) => setMinGpu(e.target.value)} className={inputCls} /></div>
                        <div className="flex-1"><label className={labelCls}>Rec GPU</label><input value={recGpu} onChange={(e) => setRecGpu(e.target.value)} className={inputCls} /></div>
                      </div>
                      <div className="flex gap-2">
                        <div className="flex-1"><label className={labelCls}>Min CPU</label><input value={minCpu} onChange={(e) => setMinCpu(e.target.value)} className={inputCls} /></div>
                        <div className="flex-1"><label className={labelCls}>Rec CPU</label><input value={recCpu} onChange={(e) => setRecCpu(e.target.value)} className={inputCls} /></div>
                      </div>
                      <div className="flex gap-2">
                        <div className="flex-1"><label className={labelCls}>Min RAM (GB)</label><input type="number" value={minRam} onChange={(e) => setMinRam(e.target.value)} className={inputCls} /></div>
                        <div className="flex-1"><label className={labelCls}>Rec RAM (GB)</label><input type="number" value={recRam} onChange={(e) => setRecRam(e.target.value)} className={inputCls} /></div>
                      </div>
```

Replace with a read-only requirements preview if available. All HTML is sanitized with DOMPurify before rendering:

```tsx
                      {requirementsHtml && (requirementsHtml.minimum || requirementsHtml.recommended) && (
                        <div>
                          <div className="text-[10px] uppercase tracking-widest text-text-muted mt-1 mb-1">Requirements (from Steam)</div>
                          <div className="text-[11px] text-text-secondary bg-bg-secondary rounded-lg p-2 max-h-40 overflow-y-auto steam-requirements"
                            dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(
                              (requirementsHtml.recommended || requirementsHtml.minimum) ?? ''
                            ) }}
                          />
                        </div>
                      )}
```

- [ ] **Step 8: Update view mode requirements display**

In view mode, replace the structured requirements block (lines 291-315) with sanitized Steam HTML rendering:

```tsx
                      {game.requirementsHtml && (game.requirementsHtml.minimum || game.requirementsHtml.recommended) && (
                        <div>
                          <div className="text-[10px] uppercase tracking-widest text-text-muted mb-2">Requirements</div>
                          {game.requirementsHtml.minimum && (
                            <div className="mb-3">
                              <div className="text-[10px] uppercase tracking-wide text-text-muted mb-1">Minimum</div>
                              <div className="text-[11px] text-text-primary bg-bg-secondary rounded-lg p-3 steam-requirements"
                                dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(game.requirementsHtml.minimum) }}
                              />
                            </div>
                          )}
                          {game.requirementsHtml.recommended && (
                            <div>
                              <div className="text-[10px] uppercase tracking-wide text-text-muted mb-1">Recommended</div>
                              <div className="text-[11px] text-text-primary bg-bg-secondary rounded-lg p-3 steam-requirements"
                                dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(game.requirementsHtml.recommended) }}
                              />
                            </div>
                          )}
                        </div>
                      )}
```

- [ ] **Step 9: Commit**

```bash
git add src/components/Games/GameDetailSheet.tsx
git commit -m "feat: render sanitized Steam HTML requirements in game detail sheet"
```

---

### Task 7: Update GameFormDialog and GameForm

**Files:**
- Modify: `src/components/Games/GameFormDialog.tsx`
- Modify: `src/components/Games/GameForm.tsx`

- [ ] **Step 1: Update GameFormDialog.tsx**

Remove requirement state variables (lines 20-25):
```typescript
  const [minGpu, setMinGpu] = useState('');
  const [recGpu, setRecGpu] = useState('');
  const [minCpu, setMinCpu] = useState('');
  const [recCpu, setRecCpu] = useState('');
  const [minRam, setMinRam] = useState('');
  const [recRam, setRecRam] = useState('');
```

Update the `useEffect` (lines 27-39) -- remove requirement setters from both branches:
```typescript
  useEffect(() => {
    if (game) {
      setName(game.name); setResolution(game.resolution);
      setStorageGb(game.storageGb?.toString() || ''); setCoverArt(game.coverArt || '');
    } else {
      setName(''); setResolution('1440p'); setStorageGb('');
      setCoverArt('');
    }
  }, [game, open]);
```

Update `handleSubmit` gameData (lines 47-51) -- remove requirements, add new fields:
```typescript
    const gameData = {
      name: name.trim(), coverArt: coverArt.trim() || null, resolution,
      storageGb: storageGb ? parseInt(storageGb, 10) : null,
      steamAppId: game?.steamAppId ?? null,
      requirementsHtml: game?.requirementsHtml ?? null,
    };
```

Remove the requirement form fields from JSX (lines 81-93) -- the entire "Requirements" section header and the three rows of min/rec GPU, CPU, RAM inputs.

- [ ] **Step 2: Update GameForm.tsx**

Same pattern. Remove requirement state variables (lines 19-24):
```typescript
  const [minGpu, setMinGpu] = useState(game?.requirements.minGpu || '');
  const [recGpu, setRecGpu] = useState(game?.requirements.recGpu || '');
  const [minCpu, setMinCpu] = useState(game?.requirements.minCpu || '');
  const [recCpu, setRecCpu] = useState(game?.requirements.recCpu || '');
  const [minRam, setMinRam] = useState(game?.requirements.minRam?.toString() || '');
  const [recRam, setRecRam] = useState(game?.requirements.recRam?.toString() || '');
```

Update `handleSubmit` gameData (lines 30-43):
```typescript
    const gameData = {
      name: name.trim(),
      coverArt: coverArt.trim() || null,
      resolution,
      storageGb: storageGb ? parseInt(storageGb, 10) : null,
      steamAppId: game?.steamAppId ?? null,
      requirementsHtml: game?.requirementsHtml ?? null,
    };
```

Remove the requirement form fields from JSX (lines 89-119) -- the "Requirements" section label and all six input fields.

Also remove the `Game` type import from line 4 if no longer used, or keep if `Props` still references it (it does -- `game?: Game`).

- [ ] **Step 3: Verify full build**

Run from `rack-manager/`:
```bash
npm run build
```
Expected: Build succeeds with no type errors.

- [ ] **Step 4: Commit**

```bash
git add src/components/Games/GameFormDialog.tsx src/components/Games/GameForm.tsx
git commit -m "refactor: remove manual requirement fields from game forms"
```

---

### Task 8: Add Steam Requirements CSS

**Files:**
- Modify: `src/index.css` (or equivalent global stylesheet)

- [ ] **Step 1: Add styles for Steam HTML content**

Steam's HTML uses `<ul>`, `<li>`, `<strong>`, `<br>` tags. These need basic styling since Tailwind's preflight strips list styles. Add to the global CSS file:

```css
.steam-requirements ul {
  list-style: none;
  padding: 0;
  margin: 0;
}

.steam-requirements li {
  padding: 2px 0;
}

.steam-requirements strong {
  color: var(--color-text-primary);
}

.steam-requirements br + br {
  display: none;
}
```

- [ ] **Step 2: Verify styling looks correct**

Run `npm run dev`, open a game with requirements, and check the rendered HTML displays cleanly.

- [ ] **Step 3: Commit**

```bash
git add src/index.css
git commit -m "style: add CSS for Steam requirements HTML rendering"
```

---

### Task 9: Clean Up Unused GPU/CPU Tier Data

**Files:**
- Check: `src/data/gpu-tiers.ts`, `src/data/cpu-tiers.ts`

- [ ] **Step 1: Check if gpu-tiers and cpu-tiers are used anywhere else**

```bash
grep -r "gpu-tiers\|cpu-tiers\|getGpuTier\|getCpuTier\|normalizeGpuName\|normalizeCpuName" src/ --include="*.ts" --include="*.tsx"
```

If the only references were from `AggregatedRequirements.tsx` (now deleted), these files are dead code.

- [ ] **Step 2: Delete if unused**

```bash
rm src/data/gpu-tiers.ts src/data/cpu-tiers.ts
```

Only delete if step 1 confirms no other references.

- [ ] **Step 3: Final build check**

Run from `rack-manager/`:
```bash
npm run build
```
Expected: Build succeeds.

- [ ] **Step 4: Commit**

```bash
git add -A
git commit -m "chore: remove unused gpu-tiers and cpu-tiers data files"
```

---

### Task 10: Manual Verification

- [ ] **Step 1: Start dev server and verify backfill**

Run `npm run dev`. Open browser console. Look for network requests to `/api/steam-backfill`. Existing games should get their requirements populated.

- [ ] **Step 2: Verify game detail sheet**

Click on a game (e.g., Cyberpunk 2077). Check:
- Requirements section shows sanitized Steam HTML with Minimum and Recommended headings
- HTML renders as styled list items, not raw tags

- [ ] **Step 3: Verify game creation**

Click "Add Game", type a name. Check:
- Steam search fetches cover art AND requirements
- Requirements preview shows in the form
- After saving, the game detail view shows the requirements

- [ ] **Step 4: Verify game editing**

Edit an existing game. Check:
- No manual requirement input fields
- Requirements display is read-only
- Changing the name re-fetches from Steam

- [ ] **Step 5: Final commit if any fixes needed**

```bash
git add -A
git commit -m "fix: address issues found during manual verification"
```
