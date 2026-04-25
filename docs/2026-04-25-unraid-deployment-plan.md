# Unraid Deployment Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship Rack Manager as a Docker container on Unraid with LAN access, persistent JSON storage, in-app import/export, and auto-update from `main` via GHCR + Watchtower.

**Architecture:** A multi-stage `Dockerfile` builds the Vite app and bundles it with a tiny zero-dependency Node HTTP server (`server/index.mjs`) that serves `dist/` plus three `/api/*` routes (full feature parity with the dev-only Vite plugin). A GitHub Actions workflow publishes `ghcr.io/<user>/rack-manager:{latest,sha-<commit>}` on every push to `main`. The app gains a "Data" menu in the sidebar with Export, Import, and Reset actions.

**Tech Stack:** Node 20 (built-in `http`/`fs/promises` only — zero runtime deps), Docker (multi-stage, `node:20-alpine`), GitHub Actions (`docker/build-push-action@v5`), Watchtower for auto-update, React + Radix DropdownMenu for the in-app Data menu.

---

## Spec & Source References

- Spec: `docs/2026-04-25-unraid-deployment-design.md`
- Existing dev-only API plugin: `rack-manager/vite.config.ts:32-150` (the three handlers `/api/data`, `/api/steam-search`, `/api/steam-backfill`)
- Existing store actions: `rack-manager/src/store/store.ts:533-552` (`exportData`, `importData`, `resetData`)
- Sidebar to extend: `rack-manager/src/components/Sidebar.tsx`

---

## File Structure

**New files:**
- `Dockerfile` (repo root)
- `.dockerignore` (repo root)
- `server/index.mjs` (repo root) — production HTTP server with `createServer({ dataDir, distDir, seedFile })` factory
- `server/index.test.mjs` (repo root) — node:test integration tests
- `.github/workflows/docker-publish.yml`
- `rack-manager/src/components/DataMenu.tsx` — sidebar dropdown (Export, Import, Reset)
- `rack-manager/src/components/DataMenu.test.tsx` — vitest + Testing Library test

**Modified files:**
- `rack-manager/src/components/Sidebar.tsx` — insert `<DataMenu />` between spacer and theme toggle
- `rack-manager/package.json` — add `@radix-ui/react-dropdown-menu` only if `radix-ui` umbrella package doesn't already export it (likely already covered)
- `README.md` (repo root) — add Deployment section

**One responsibility per file:**
- `server/index.mjs` — HTTP routing, static file serving, JSON IO, first-run seeding. No business logic.
- `DataMenu.tsx` — UI for triggering store actions; no store mutations beyond calling existing actions.

---

## Task 1: Production HTTP server with `/api/data`

**Files:**
- Create: `server/index.mjs`
- Create: `server/index.test.mjs`

The server must be a factory function so tests can start it on an ephemeral port. It mirrors the dev plugin's `/api/data` GET/POST behavior, serves static files from `distDir`, falls back to `index.html` for unknown non-`/api/` paths (SPA routing), and seeds `dataDir/rack-data.json` from `seedFile` on first GET if absent.

- [ ] **Step 1: Write the failing test**

Create `server/index.test.mjs`:

```js
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer } from './index.mjs';

let baseUrl;
let stopServer;
let workDir;
let dataDir;
let distDir;
let seedFile;

before(async () => {
  workDir = await mkdtemp(join(tmpdir(), 'rack-server-'));
  dataDir = join(workDir, 'data');
  distDir = join(workDir, 'dist');
  seedFile = join(workDir, 'initial-data.json');
  await mkdir(distDir, { recursive: true });
  await writeFile(join(distDir, 'index.html'), '<html><body>app</body></html>');
  await writeFile(join(distDir, 'asset.js'), 'console.log("hi");');
  await writeFile(seedFile, JSON.stringify({ rack: { totalU: 12, slots: [] }, devices: {}, games: {}, components: {} }));

  const server = await createServer({ dataDir, distDir, seedFile, port: 0 });
  stopServer = server.stop;
  baseUrl = `http://127.0.0.1:${server.port}`;
});

after(async () => {
  await stopServer();
  await rm(workDir, { recursive: true, force: true });
});

test('GET /api/data seeds from initial file when absent', async () => {
  const res = await fetch(`${baseUrl}/api/data`);
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.rack.totalU, 12);
});

test('POST /api/data writes the body to disk', async () => {
  const payload = { rack: { totalU: 25, slots: [] }, devices: {}, games: {}, components: {} };
  const res = await fetch(`${baseUrl}/api/data`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(payload),
  });
  assert.equal(res.status, 200);
  const onDisk = JSON.parse(await readFile(join(dataDir, 'rack-data.json'), 'utf-8'));
  assert.equal(onDisk.rack.totalU, 25);

  const getAfter = await fetch(`${baseUrl}/api/data`);
  const body = await getAfter.json();
  assert.equal(body.rack.totalU, 25);
});

test('GET /asset.js serves static file with correct content-type', async () => {
  const res = await fetch(`${baseUrl}/asset.js`);
  assert.equal(res.status, 200);
  assert.match(res.headers.get('content-type') ?? '', /javascript/);
  assert.match(await res.text(), /console\.log/);
});

test('GET /unknown-route falls back to index.html (SPA)', async () => {
  const res = await fetch(`${baseUrl}/games/whatever`);
  assert.equal(res.status, 200);
  assert.match(res.headers.get('content-type') ?? '', /html/);
  assert.match(await res.text(), /<body>app<\/body>/);
});

test('unknown /api/ path returns 404', async () => {
  const res = await fetch(`${baseUrl}/api/does-not-exist`);
  assert.equal(res.status, 404);
});
```

- [ ] **Step 2: Run the test and confirm it fails**

Run from repo root: `node --test server/index.test.mjs`
Expected: FAIL with `Cannot find module './index.mjs'`.

- [ ] **Step 3: Implement `server/index.mjs`**

Create `server/index.mjs`:

```js
import { createServer as createHttpServer } from 'node:http';
import { readFile, writeFile, mkdir, stat, copyFile } from 'node:fs/promises';
import { join, extname, normalize, sep } from 'node:path';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js':   'application/javascript; charset=utf-8',
  '.mjs':  'application/javascript; charset=utf-8',
  '.css':  'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg':  'image/svg+xml',
  '.png':  'image/png',
  '.jpg':  'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico':  'image/x-icon',
  '.woff': 'font/woff',
  '.woff2':'font/woff2',
  '.txt':  'text/plain; charset=utf-8',
};

async function exists(path) {
  try { await stat(path); return true; } catch { return false; }
}

async function readBody(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  return Buffer.concat(chunks).toString('utf-8');
}

function send(res, status, body, headers = {}) {
  res.writeHead(status, headers);
  res.end(body);
}

async function ensureDataFile(dataFile, seedFile) {
  if (await exists(dataFile)) return;
  await mkdir(join(dataFile, '..'), { recursive: true });
  await copyFile(seedFile, dataFile);
}

async function handleApiData(req, res, dataFile, seedFile) {
  if (req.method === 'GET') {
    await ensureDataFile(dataFile, seedFile);
    const body = await readFile(dataFile, 'utf-8');
    return send(res, 200, body, { 'content-type': 'application/json; charset=utf-8' });
  }
  if (req.method === 'POST') {
    const body = await readBody(req);
    await mkdir(join(dataFile, '..'), { recursive: true });
    await writeFile(dataFile, body, 'utf-8');
    return send(res, 200, JSON.stringify({ ok: true }), { 'content-type': 'application/json; charset=utf-8' });
  }
  return send(res, 405, '');
}

async function serveStatic(req, res, distDir) {
  // Strip query string, normalise, prevent path traversal.
  const urlPath = decodeURIComponent((req.url ?? '/').split('?')[0]);
  const safePath = normalize(urlPath).replace(/^([/\\])+/, '');
  const candidate = join(distDir, safePath);
  if (!candidate.startsWith(distDir + sep) && candidate !== distDir) {
    return send(res, 403, 'Forbidden');
  }
  if (urlPath === '/' || !(await exists(candidate)) || (await stat(candidate)).isDirectory()) {
    const html = await readFile(join(distDir, 'index.html'));
    return send(res, 200, html, { 'content-type': MIME['.html'] });
  }
  const ext = extname(candidate).toLowerCase();
  const buf = await readFile(candidate);
  return send(res, 200, buf, { 'content-type': MIME[ext] ?? 'application/octet-stream' });
}

export async function createServer({ dataDir, distDir, seedFile, port = 8080 }) {
  const dataFile = join(dataDir, 'rack-data.json');

  const server = createHttpServer(async (req, res) => {
    try {
      const url = req.url ?? '/';
      if (url === '/api/data' || url.startsWith('/api/data?')) {
        return await handleApiData(req, res, dataFile, seedFile);
      }
      if (url.startsWith('/api/')) {
        return send(res, 404, '');
      }
      return await serveStatic(req, res, distDir);
    } catch (err) {
      console.error('[server] error', err);
      send(res, 500, 'Internal Server Error');
    }
  });

  await new Promise((resolve) => server.listen(port, '0.0.0.0', resolve));
  const actualPort = server.address().port;

  return {
    port: actualPort,
    stop: () => new Promise((resolve, reject) => server.close((err) => err ? reject(err) : resolve())),
  };
}

// Direct execution (not tests): boot from env vars.
if (import.meta.url === `file://${process.argv[1]}`) {
  const dataDir = process.env.DATA_DIR ?? '/app/data';
  const distDir = process.env.DIST_DIR ?? '/app/dist';
  const seedFile = process.env.SEED_FILE ?? '/app/seed/initial-data.json';
  const port = Number(process.env.PORT ?? 8080);
  createServer({ dataDir, distDir, seedFile, port }).then(({ port }) => {
    console.log(`rack-manager listening on 0.0.0.0:${port}`);
  }).catch((err) => {
    console.error('failed to start', err);
    process.exit(1);
  });
}
```

- [ ] **Step 4: Run the test and confirm it passes**

Run: `node --test server/index.test.mjs`
Expected: 5 tests pass.

- [ ] **Step 5: Commit**

```bash
git add server/index.mjs server/index.test.mjs
git commit -m "feat(server): add production HTTP server with /api/data and SPA fallback"
```

---

## Task 2: Port `/api/steam-search` to the production server

**Files:**
- Modify: `server/index.mjs`
- Modify: `server/index.test.mjs`

The dev plugin proxies Steam search results so the browser can fetch enriched game metadata without a CORS blowup. We need the same in prod, otherwise `GameDetailSheet.tsx:77` will 404.

- [ ] **Step 1: Write the failing test**

Append to `server/index.test.mjs`:

```js
import { mock } from 'node:test';

test('GET /api/steam-search returns null when term missing', async () => {
  const res = await fetch(`${baseUrl}/api/steam-search`);
  assert.equal(res.status, 200);
  assert.equal(await res.text(), 'null');
});

test('GET /api/steam-search returns appId/name/coverUrl for a known term', async () => {
  // Stub global fetch for the duration of this test.
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (url) => {
    const u = String(url);
    if (u.includes('/api/storesearch/')) {
      return new Response(JSON.stringify({ items: [{ id: 12345, name: 'Test Game' }] }), { status: 200 });
    }
    if (u.includes('/api/appdetails')) {
      return new Response(JSON.stringify({ '12345': { success: true, data: { pc_requirements: { minimum: 'min', recommended: 'rec' } } } }), { status: 200 });
    }
    return realFetch(url);
  };
  try {
    const res = await fetch(`${baseUrl}/api/steam-search?term=test`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.appId, 12345);
    assert.equal(body.name, 'Test Game');
    assert.equal(body.requirementsHtml.minimum, 'min');
    assert.match(body.coverUrl, /12345/);
  } finally {
    globalThis.fetch = realFetch;
  }
});
```

- [ ] **Step 2: Run the test and confirm it fails**

Run: `node --test server/index.test.mjs`
Expected: the two new tests fail (404 for the steam-search route).

- [ ] **Step 3: Add the route handler in `server/index.mjs`**

Add this helper above `createServer`:

```js
async function fetchSteamRequirements(appId) {
  try {
    const r = await fetch(`https://store.steampowered.com/api/appdetails?appids=${appId}`);
    if (!r.ok) return { minimum: null, recommended: null };
    const data = await r.json();
    const appData = data[String(appId)];
    if (!appData?.success || !appData.data?.pc_requirements) return { minimum: null, recommended: null };
    if (Array.isArray(appData.data.pc_requirements)) return { minimum: null, recommended: null };
    const reqs = appData.data.pc_requirements;
    return { minimum: reqs.minimum || null, recommended: reqs.recommended || null };
  } catch {
    return { minimum: null, recommended: null };
  }
}

async function handleSteamSearch(req, res) {
  if (req.method !== 'GET') return send(res, 405, '');
  const u = new URL(req.url, 'http://localhost');
  const term = u.searchParams.get('term');
  if (!term) return send(res, 200, 'null', { 'content-type': 'application/json; charset=utf-8' });
  try {
    const r = await fetch(`https://store.steampowered.com/api/storesearch/?term=${encodeURIComponent(term)}&l=english&cc=US`);
    if (!r.ok) return send(res, 200, 'null', { 'content-type': 'application/json; charset=utf-8' });
    const data = await r.json();
    if (!data.items || data.items.length === 0) {
      return send(res, 200, 'null', { 'content-type': 'application/json; charset=utf-8' });
    }
    const appId = data.items[0].id;
    const name = data.items[0].name;
    const coverUrl = `https://steamcdn-a.akamaihd.net/steam/apps/${appId}/library_600x900_2x.jpg`;
    const requirementsHtml = await fetchSteamRequirements(appId);
    return send(res, 200, JSON.stringify({ appId, name, coverUrl, requirementsHtml }), { 'content-type': 'application/json; charset=utf-8' });
  } catch {
    return send(res, 502, JSON.stringify({ error: 'Steam API request failed' }), { 'content-type': 'application/json; charset=utf-8' });
  }
}
```

In the request handler inside `createServer`, route to it before the static fallback. Replace the existing routing block with:

```js
const url = req.url ?? '/';
if (url === '/api/data' || url.startsWith('/api/data?')) {
  return await handleApiData(req, res, dataFile, seedFile);
}
if (url === '/api/steam-search' || url.startsWith('/api/steam-search?')) {
  return await handleSteamSearch(req, res);
}
if (url.startsWith('/api/')) {
  return send(res, 404, '');
}
return await serveStatic(req, res, distDir);
```

- [ ] **Step 4: Run the tests and confirm they pass**

Run: `node --test server/index.test.mjs`
Expected: all 7 tests pass.

- [ ] **Step 5: Commit**

```bash
git add server/index.mjs server/index.test.mjs
git commit -m "feat(server): add /api/steam-search proxy"
```

---

## Task 3: Port `/api/steam-backfill` to the production server

**Files:**
- Modify: `server/index.mjs`
- Modify: `server/index.test.mjs`

Used by `store.ts:569` (`backfillSteamRequirements`). Accepts a POSTed array of `{id, name, steamAppId}` and returns enriched results.

- [ ] **Step 1: Write the failing test**

Append to `server/index.test.mjs`:

```js
test('POST /api/steam-backfill returns enriched requirements per game', async () => {
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (url) => {
    const u = String(url);
    if (u.includes('/api/storesearch/')) {
      return new Response(JSON.stringify({ items: [{ id: 999 }] }), { status: 200 });
    }
    if (u.includes('/api/appdetails')) {
      return new Response(JSON.stringify({ '999': { success: true, data: { pc_requirements: { minimum: 'm', recommended: 'r' } } } }), { status: 200 });
    }
    return realFetch(url);
  };
  try {
    const res = await fetch(`${baseUrl}/api/steam-backfill`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify([{ id: 'g1', name: 'Some Game', steamAppId: null }]),
    });
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.length, 1);
    assert.equal(body[0].id, 'g1');
    assert.equal(body[0].steamAppId, 999);
    assert.equal(body[0].requirementsHtml.minimum, 'm');
  } finally {
    globalThis.fetch = realFetch;
  }
});
```

- [ ] **Step 2: Run the test and confirm it fails**

Run: `node --test server/index.test.mjs`
Expected: the new test 404s.

- [ ] **Step 3: Add the handler in `server/index.mjs`**

Add this function next to `handleSteamSearch`:

```js
async function handleSteamBackfill(req, res) {
  if (req.method !== 'POST') return send(res, 405, '');
  let games;
  try {
    games = JSON.parse(await readBody(req));
  } catch {
    return send(res, 400, JSON.stringify({ error: 'Invalid request body' }), { 'content-type': 'application/json; charset=utf-8' });
  }
  const results = [];
  for (const game of games) {
    try {
      let appId = game.steamAppId;
      if (!appId) {
        const r = await fetch(`https://store.steampowered.com/api/storesearch/?term=${encodeURIComponent(game.name)}&l=english&cc=US`);
        if (!r.ok) continue;
        const data = await r.json();
        if (!data.items || data.items.length === 0) continue;
        appId = data.items[0].id;
      }
      const requirementsHtml = await fetchSteamRequirements(appId);
      results.push({ id: game.id, steamAppId: appId, requirementsHtml });
    } catch {
      // skip
    }
  }
  return send(res, 200, JSON.stringify(results), { 'content-type': 'application/json; charset=utf-8' });
}
```

Add the route in the request handler (above the catch-all `/api/` 404):

```js
if (url === '/api/steam-backfill') {
  return await handleSteamBackfill(req, res);
}
```

- [ ] **Step 4: Run the tests and confirm they pass**

Run: `node --test server/index.test.mjs`
Expected: all 8 tests pass.

- [ ] **Step 5: Commit**

```bash
git add server/index.mjs server/index.test.mjs
git commit -m "feat(server): add /api/steam-backfill"
```

---

## Task 4: Dockerfile + .dockerignore

**Files:**
- Create: `Dockerfile`
- Create: `.dockerignore`

Multi-stage build. Builder runs `npm ci` and `npm run build` inside `rack-manager/`. Runtime is a minimal `node:20-alpine` with only `dist/`, the server, and the seed file.

- [ ] **Step 1: Create `.dockerignore`**

```
node_modules
**/node_modules
rack-manager/dist
data
.git
.github
.worktrees
.claude
docs
inspiration
*.md
!rack-manager/README.md
.env*
.DS_Store
```

- [ ] **Step 2: Create `Dockerfile`**

```dockerfile
# syntax=docker/dockerfile:1.7

FROM node:20-alpine AS builder
WORKDIR /build
COPY rack-manager/package.json rack-manager/package-lock.json ./
RUN npm ci
COPY rack-manager/ ./
RUN npm run build

FROM node:20-alpine AS runtime
WORKDIR /app
COPY --from=builder /build/dist ./dist
COPY --from=builder /build/src/data/initial-data.json ./seed/initial-data.json
COPY server/index.mjs ./server/index.mjs
ENV NODE_ENV=production \
    DATA_DIR=/app/data \
    DIST_DIR=/app/dist \
    SEED_FILE=/app/seed/initial-data.json \
    PORT=8080
EXPOSE 8080
VOLUME ["/app/data"]
CMD ["node", "server/index.mjs"]
```

- [ ] **Step 3: Build the image locally to verify it works**

Run from repo root: `docker build -t rack-manager:local .`
Expected: build succeeds, final image tagged `rack-manager:local`. If you don't have Docker installed locally, skip this and rely on CI in Task 5.

- [ ] **Step 4: Smoke-run the image**

Run: `docker run --rm -p 8181:8080 -v "$(pwd)/.tmp-rack-data":/app/data rack-manager:local`
Then in another terminal: `curl -s http://127.0.0.1:8181/api/data | head -c 200`
Expected: JSON output starting with `{"rack":{"totalU":...`. Stop the container with Ctrl+C and `rm -rf .tmp-rack-data`.

- [ ] **Step 5: Commit**

```bash
git add Dockerfile .dockerignore
git commit -m "build: add multi-stage Dockerfile and dockerignore"
```

---

## Task 5: GitHub Actions workflow to publish to GHCR

**Files:**
- Create: `.github/workflows/docker-publish.yml`

- [ ] **Step 1: Create the workflow**

```yaml
name: docker-publish

on:
  push:
    branches: [main]
  workflow_dispatch:

permissions:
  contents: read
  packages: write

jobs:
  build-and-push:
    runs-on: ubuntu-latest
    steps:
      - name: Checkout
        uses: actions/checkout@v4

      - name: Set up Docker Buildx
        uses: docker/setup-buildx-action@v3

      - name: Log in to GHCR
        uses: docker/login-action@v3
        with:
          registry: ghcr.io
          username: ${{ github.actor }}
          password: ${{ secrets.GITHUB_TOKEN }}

      - name: Compute image metadata
        id: meta
        uses: docker/metadata-action@v5
        with:
          images: ghcr.io/${{ github.repository_owner }}/rack-manager
          tags: |
            type=raw,value=latest,enable={{is_default_branch}}
            type=sha,prefix=sha-

      - name: Build and push
        uses: docker/build-push-action@v5
        with:
          context: .
          platforms: linux/amd64
          push: true
          tags: ${{ steps.meta.outputs.tags }}
          labels: ${{ steps.meta.outputs.labels }}
          cache-from: type=gha
          cache-to: type=gha,mode=max
```

- [ ] **Step 2: Commit and push to trigger the first run**

```bash
git add .github/workflows/docker-publish.yml
git commit -m "ci: publish Docker image to ghcr.io on push to main"
```

- [ ] **Step 3: After push, verify the workflow succeeded**

In GitHub UI: Actions tab → `docker-publish` → confirm green build.
Then: Profile → Packages → `rack-manager` → Package settings → Change visibility → **Public**. (Without this, Unraid pulls will fail.)

---

## Task 6: Verify `AppData` import/export covers every configurable field

**Files:**
- Read-only audit: `rack-manager/src/store/store.ts`, `rack-manager/src/components/Detail/`, `rack-manager/src/components/Games/GameDetailSheet.tsx`, `rack-manager/src/components/Components/ComponentDetailSheet.tsx`

This is a one-time verification, not a code change. The plan demands it (per spec) so the next task can ship with confidence.

- [ ] **Step 1: Enumerate every editable field across all detail sheets**

Open each detail sheet file and list every field bound to a store-mutation call (`updateDevice`, `updateGame`, `updateComponent`, `setTotalU`, etc.). Write the list in a scratch buffer.

- [ ] **Step 2: Cross-check against the persisted `AppData` shape**

Read `rack-manager/src/store/store.ts` around the `AppData` definition and the `loadData`/`saveData` functions. Confirm every field from Step 1 is part of `{ rack, devices, games, components }` and survives a round trip.

- [ ] **Step 3: Manual round-trip sanity check**

In the dev environment: edit several fields (rack totalU, a device name, a game's Steam app id, a component's spec), then call `useStore.getState().exportData()` from the browser console. Confirm every edit appears in the JSON. Then call `useStore.getState().importData(<the same string>)` and confirm the UI is unchanged.

- [ ] **Step 4: If any field is missing, file it as a bug and fix before continuing**

If everything is covered, no commit needed — proceed to Task 7. If not, append the gap to `rack-manager/BUGS.md` (per the project rule in `CLAUDE.md`) and add a fix commit before moving on.

---

## Task 7: `DataMenu` component (Export, Import, Reset)

**Files:**
- Create: `rack-manager/src/components/DataMenu.tsx`
- Create: `rack-manager/src/components/DataMenu.test.tsx`

Renders an icon button that opens a Radix DropdownMenu with three items. Import uses a hidden `<input type="file">`. Destructive actions (Import and Reset) show a `window.confirm` prompt.

- [ ] **Step 1: Confirm radix dropdown is available**

Run: `grep -n '"radix-ui"' rack-manager/package.json`
Expected: a single `radix-ui` umbrella dependency. The project already imports `Tabs` from it (`Sidebar.tsx:1`); `DropdownMenu` is exported from the same umbrella. If the import fails at compile time later, install with `cd rack-manager && npm install @radix-ui/react-dropdown-menu` and import from there instead.

- [ ] **Step 2: Write the failing test**

Create `rack-manager/src/components/DataMenu.test.tsx`:

```tsx
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { DataMenu } from './DataMenu';
import { useStore } from '../store/store';

vi.mock('../store/store', () => {
  const exportData = vi.fn(() => '{"rack":{"totalU":12,"slots":[]},"devices":{},"games":{},"components":{}}');
  const importData = vi.fn();
  const resetData = vi.fn();
  return {
    useStore: Object.assign(
      (selector?: (s: unknown) => unknown) => {
        const state = { exportData, importData, resetData };
        return selector ? selector(state) : state;
      },
      { getState: () => ({ exportData, importData, resetData }) },
    ),
  };
});

describe('DataMenu', () => {
  beforeEach(() => {
    vi.spyOn(window, 'confirm').mockReturnValue(true);
  });

  it('Export item triggers a download blob', () => {
    const createObjectURL = vi.fn(() => 'blob:mock');
    const revokeObjectURL = vi.fn();
    Object.assign(URL, { createObjectURL, revokeObjectURL });

    render(<DataMenu />);
    fireEvent.click(screen.getByLabelText(/data menu/i));
    fireEvent.click(screen.getByText(/^export$/i));

    const exportData = (useStore as unknown as { getState: () => { exportData: ReturnType<typeof vi.fn> } }).getState().exportData;
    expect(exportData).toHaveBeenCalledTimes(1);
    expect(createObjectURL).toHaveBeenCalledTimes(1);
  });

  it('Reset item asks for confirmation then calls resetData', () => {
    render(<DataMenu />);
    fireEvent.click(screen.getByLabelText(/data menu/i));
    fireEvent.click(screen.getByText(/reset/i));

    expect(window.confirm).toHaveBeenCalledTimes(1);
    const resetData = (useStore as unknown as { getState: () => { resetData: ReturnType<typeof vi.fn> } }).getState().resetData;
    expect(resetData).toHaveBeenCalledTimes(1);
  });

  it('Reset does nothing when user cancels confirmation', () => {
    (window.confirm as unknown as ReturnType<typeof vi.fn>).mockReturnValueOnce(false);
    render(<DataMenu />);
    fireEvent.click(screen.getByLabelText(/data menu/i));
    fireEvent.click(screen.getByText(/reset/i));

    const resetData = (useStore as unknown as { getState: () => { resetData: ReturnType<typeof vi.fn> } }).getState().resetData;
    expect(resetData).not.toHaveBeenCalled();
  });
});
```

- [ ] **Step 3: Run the test and confirm it fails**

Run from `rack-manager/`: `npx vitest run src/components/DataMenu.test.tsx`
Expected: FAIL — `DataMenu` not defined.

- [ ] **Step 4: Implement `DataMenu.tsx`**

Create `rack-manager/src/components/DataMenu.tsx`:

```tsx
import { useRef } from 'react';
import { DropdownMenu } from 'radix-ui';
import { useStore } from '../store/store';

function todayStamp() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function DataMenu() {
  const exportData = useStore((s) => s.exportData);
  const importData = useStore((s) => s.importData);
  const resetData = useStore((s) => s.resetData);
  const fileInputRef = useRef<HTMLInputElement>(null);

  function handleExport() {
    const json = exportData();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `rack-data-${todayStamp()}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  function handleImportClick() {
    fileInputRef.current?.click();
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!window.confirm('Import will replace all current rack, device, game, and component data. Continue?')) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      importData(text);
    };
    reader.readAsText(file);
  }

  function handleReset() {
    if (!window.confirm('Reset to default data? This will overwrite all current data.')) return;
    resetData();
  }

  return (
    <>
      <DropdownMenu.Root>
        <DropdownMenu.Trigger asChild>
          <button
            aria-label="Data menu"
            className="flex items-center justify-center w-10 h-10 rounded-[10px] text-sidebar-icon-inactive hover:text-sidebar-icon-active hover:bg-sidebar-active-bg transition-colors"
          >
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <ellipse cx="9" cy="4" rx="6" ry="2" />
              <path d="M3 4v5c0 1.1 2.7 2 6 2s6-.9 6-2V4" />
              <path d="M3 9v5c0 1.1 2.7 2 6 2s6-.9 6-2V9" />
            </svg>
          </button>
        </DropdownMenu.Trigger>
        <DropdownMenu.Portal>
          <DropdownMenu.Content
            side="right"
            align="end"
            sideOffset={8}
            className="min-w-[160px] rounded-md border border-sidebar-border bg-bg-primary p-1 shadow-lg"
          >
            <DropdownMenu.Item
              onSelect={handleExport}
              className="px-3 py-1.5 text-sm rounded cursor-pointer outline-none data-[highlighted]:bg-sidebar-active-bg"
            >
              Export
            </DropdownMenu.Item>
            <DropdownMenu.Item
              onSelect={handleImportClick}
              className="px-3 py-1.5 text-sm rounded cursor-pointer outline-none data-[highlighted]:bg-sidebar-active-bg"
            >
              Import
            </DropdownMenu.Item>
            <DropdownMenu.Separator className="h-px bg-sidebar-border my-1" />
            <DropdownMenu.Item
              onSelect={handleReset}
              className="px-3 py-1.5 text-sm rounded cursor-pointer outline-none data-[highlighted]:bg-sidebar-active-bg"
            >
              Reset
            </DropdownMenu.Item>
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>
      <input
        ref={fileInputRef}
        type="file"
        accept="application/json"
        className="hidden"
        onChange={handleFileChange}
      />
    </>
  );
}
```

- [ ] **Step 5: Run the test and confirm it passes**

Run from `rack-manager/`: `npx vitest run src/components/DataMenu.test.tsx`
Expected: 3 tests pass. If `DropdownMenu` import errors, fall back to `import * as DropdownMenu from '@radix-ui/react-dropdown-menu'` after `npm install @radix-ui/react-dropdown-menu`.

- [ ] **Step 6: Commit**

```bash
git add rack-manager/src/components/DataMenu.tsx rack-manager/src/components/DataMenu.test.tsx
git commit -m "feat(ui): add DataMenu with export, import, and reset actions"
```

---

## Task 8: Wire `DataMenu` into the Sidebar

**Files:**
- Modify: `rack-manager/src/components/Sidebar.tsx`

Place the menu between the spacer and the theme toggle.

- [ ] **Step 1: Modify `Sidebar.tsx`**

At the top of the file, add the import:

```tsx
import { DataMenu } from './DataMenu';
```

Find the block in `Sidebar.tsx` immediately after `<div className="flex-1" />` (the spacer) and immediately before the theme toggle `<button>`. Insert:

```tsx
<DataMenu />
```

- [ ] **Step 2: Manual visual check**

Run from `rack-manager/`: `npm run dev`
Open `http://<machine-ip>:5173` (the Vite output line shows the actual host:port). Confirm the database icon appears in the sidebar above the theme toggle. Click it; the dropdown should open with Export / Import / Reset.

- [ ] **Step 3: Smoke test the round trip**

In the dev app: change the rack `totalU` to 30. Click Data → Export — confirm a `rack-data-YYYY-MM-DD.json` file downloads and contains `"totalU":30`. Click Data → Reset → OK — confirm `totalU` returns to the initial value. Click Data → Import → select the previously downloaded file → OK — confirm `totalU` is back to 30.

- [ ] **Step 4: Run the full test suite to catch regressions**

Run from `rack-manager/`: `npm run test`
Expected: all tests pass.

- [ ] **Step 5: Commit**

```bash
git add rack-manager/src/components/Sidebar.tsx
git commit -m "feat(ui): expose DataMenu in the sidebar"
```

---

## Task 9: README — Deployment section

**Files:**
- Modify: `README.md` (repo root)

The README must walk a fresh user from zero to a running container.

- [ ] **Step 1: Read the current README to find a sensible insertion point**

Run: `cat README.md`
Pick the spot immediately after any existing usage/setup section but before any contributor notes. If the file is sparse, append to the end.

- [ ] **Step 2: Add the Deployment section**

Append (or insert) this exact section:

````markdown
## Deployment (Unraid via Docker + GHCR)

This deploys Rack Manager to an Unraid server, with auto-update from the GitHub repo and a JSON file persisted to the Unraid host.

### Prerequisites

- A GitHub account that owns (or has a fork of) this repo.
- Unraid 6.10 or newer with Docker enabled.
- The Community Applications plugin (only required for Watchtower).

### One-time GitHub setup

1. Push to `main` (or trigger the `docker-publish` workflow manually under the Actions tab). This builds and pushes `ghcr.io/<your-username>/rack-manager:latest` and `ghcr.io/<your-username>/rack-manager:sha-<commit>`.
2. **Make the image public** (otherwise Unraid cannot pull it):
   - GitHub → your profile picture → **Your packages**
   - Open `rack-manager`
   - **Package settings** → **Danger Zone** → **Change visibility** → **Public**

### One-time Unraid setup

1. In Unraid, create the appdata directory: `/mnt/user/appdata/rack-manager/data` (use the file manager or `mkdir -p` over SSH).
2. **Docker tab → Add Container**, fill in:

   | Field | Value |
   |---|---|
   | Name | `rack-manager` |
   | Repository | `ghcr.io/<your-username>/rack-manager:latest` |
   | Network Type | `bridge` |
   | Port | Container `8080` → Host `8181` (any free port works; `8080` is often already in use) |
   | Path | Container `/app/data` → Host `/mnt/user/appdata/rack-manager/data` |

3. Apply. Once running, open `http://<unraid-ip>:8181` from any device on your LAN.

### Auto-updates with Watchtower

1. **Docker tab → Add Container**:

   | Field | Value |
   |---|---|
   | Repository | `containrrr/watchtower:latest` |
   | Path | Container `/var/run/docker.sock` → Host `/var/run/docker.sock` |
   | Post Arguments | `--cleanup --interval 3600` |

2. Apply. Watchtower polls hourly, pulls newer `:latest` images, restarts the affected containers, and removes the old image (`--cleanup`).

By default Watchtower watches every container on the host. To restrict it to `rack-manager` only, change the post-args to `--cleanup --interval 3600 --label-enable` and add the label `com.centurylinklabs.watchtower.enable=true` to the rack-manager container.

### Updating manually

Three options, pick whichever you prefer:

- **Automatic** — Watchtower (above), every hour.
- **Unraid UI** — Docker tab → click **Check for Updates** → if an update is shown, click **Apply Update** on the rack-manager row.
- **CLI** — over SSH: `docker pull ghcr.io/<your-username>/rack-manager:latest && docker restart rack-manager`.

### Importing your existing dev data

1. In your dev environment, click the **Data** icon in the sidebar → **Export**. (Or copy `rack-manager/data/rack-data.json` from the dev repo directly — both produce the same file.)
2. In the deployed instance, click the **Data** icon → **Import** → select the file → confirm. The server writes the file to `/mnt/user/appdata/rack-manager/data/rack-data.json` and all other browsers will pick it up on next reload.

### Backing up

Either:

- **In-app:** Sidebar → **Data** → **Export** downloads a complete JSON snapshot.
- **On the host:** `/mnt/user/appdata/rack-manager/data/rack-data.json` is the entire app state. Any standard appdata backup tool (e.g., the CA Backup/Restore plugin) covers it.

### Rolling back

In the Unraid container template, change Repository from `ghcr.io/<your-username>/rack-manager:latest` to `ghcr.io/<your-username>/rack-manager:sha-<commit>` to pin a specific build. (Find SHAs under the GitHub package's Versions list.)

### Troubleshooting

- **Container won't start** — Port collision. Pick a different host port in the container template.
- **Unraid can't pull the image** — Check that the GHCR package visibility is set to Public.
- **"Updates not appearing"** — Check Watchtower logs (Docker tab → Watchtower → Logs). Confirm the rack-manager container's tag is `:latest`, not a pinned `:sha-*`.
- **Data resets on container restart** — Confirm the bind mount path under Path is `/app/data` → `/mnt/user/appdata/rack-manager/data` and that the host directory exists and is writable.
- **Import did nothing** — Open the browser devtools console. The store logs `Invalid import data:` with the JSON parse error if the file is malformed.
````

- [ ] **Step 3: Confirm the README walks a fresh user end to end**

Re-read the section as if you'd never seen the project. Every step that requires a value (port number, path, repository string) should be filled in literally — no `<placeholder>` left other than `<your-username>` and `<unraid-ip>`. If something is vague, fix it before committing.

- [ ] **Step 4: Commit**

```bash
git add README.md
git commit -m "docs: add Unraid deployment guide to README"
```

---

## Task 10: End-to-end smoke test on Unraid

**Files:** none (verification only)

This task is a manual gate before declaring the work done. Do not skip it.

- [ ] **Step 1: Push and confirm CI green**

```bash
git push
```

In GitHub: Actions tab → confirm `docker-publish` succeeded for the latest commit. Check that both `:latest` and `:sha-<commit>` tags exist in the GHCR package's Versions list.

- [ ] **Step 2: Make the GHCR package Public** (one-time, only if not already done in Task 5 Step 3)

Profile → Packages → `rack-manager` → Package settings → Change visibility → Public.

- [ ] **Step 3: Add the container in Unraid**

Use the values from the README. Start the container.

- [ ] **Step 4: Verify LAN access**

From any device on the LAN, open `http://<unraid-ip>:8181`. Confirm the app loads, shows the seeded initial data, and that `http://<unraid-ip>:8181/api/data` returns JSON.

- [ ] **Step 5: Verify dev → prod import**

Export a JSON from dev, import it into the deployed instance via the Data menu. Hard-reload the browser and confirm the imported data persists. SSH into Unraid and `cat /mnt/user/appdata/rack-manager/data/rack-data.json` to confirm the file on disk matches.

- [ ] **Step 6: Verify auto-update**

Push a trivial change to `main` (e.g., a comment). Wait for CI to publish a new `:latest`. Either wait up to an hour for Watchtower or click **Force Update** in the Unraid Docker tab. Confirm the container restarts on the new image and that the data file survives the restart.

- [ ] **Step 7: Append to BUGS.md if anything broke**

Per the project rule in `CLAUDE.md`, any bug discovered during this smoke test must be appended to `rack-manager/BUGS.md` before closing the work.
