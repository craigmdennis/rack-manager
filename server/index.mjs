import { createServer as createHttpServer } from 'node:http';
import { readFile, writeFile, mkdir, stat, copyFile } from 'node:fs/promises';
import { join, dirname, extname, normalize, sep } from 'node:path';
import { generateSvg } from './generate-svg.mjs';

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

const MAX_DATA_BYTES = 5 * 1024 * 1024; // 5 MB
const REQUIRED_KEYS = ['rack', 'devices', 'components', 'games'];

async function readBody(req, maxBytes = Infinity) {
  const chunks = [];
  let total = 0;
  for await (const chunk of req) {
    total += chunk.length;
    if (total > maxBytes) {
      const err = new Error('payload too large');
      err.code = 'PAYLOAD_TOO_LARGE';
      throw err;
    }
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString('utf-8');
}

function validateDataPayload(raw) {
  if (raw.length > MAX_DATA_BYTES) return { ok: false, error: 'Payload exceeds 5MB limit' };
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { ok: false, error: 'Body is not valid JSON' };
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { ok: false, error: 'Body must be a JSON object' };
  }
  for (const key of REQUIRED_KEYS) {
    if (!(key in parsed)) return { ok: false, error: `Missing required key: ${key}` };
  }
  if (!parsed.rack || typeof parsed.rack !== 'object') return { ok: false, error: 'rack must be an object' };
  // Schema version 1 also carried rack.slots; the client migrates it, so both shapes are accepted.
  if (typeof parsed.rack.totalU !== 'number') return { ok: false, error: 'rack.totalU must be a number' };
  if (typeof parsed.devices !== 'object' || parsed.devices === null) return { ok: false, error: 'devices must be an object' };
  if (typeof parsed.games !== 'object' || parsed.games === null) return { ok: false, error: 'games must be an object' };
  if (typeof parsed.components !== 'object' || parsed.components === null) return { ok: false, error: 'components must be an object' };
  return { ok: true, data: parsed };
}

// Mirrors the Vite plugin guard added on 2026-04-17 after a fresh-origin boot
// clobbered populated server data with the in-memory seed. Refuses any write
// that would silently drop 3+ entries unless the caller sets
// X-Force-Overwrite: true (sent by deliberate import/reset actions).
function detectDataLoss(incoming, existingRaw) {
  let existing;
  try {
    existing = JSON.parse(existingRaw);
  } catch {
    return null;
  }
  if (!existing.devices || !existing.games || !existing.components) return null;
  const count = (d) => ['devices', 'games', 'components', 'templates'].reduce((n, k) => n + Object.keys(d[k] ?? {}).length, 0);
  const before = count(existing);
  const after = count(incoming);
  const dropped = before - after;
  if (dropped >= 3) {
    return `Refusing write: would drop ${dropped} entries (devices+games+components+templates). Send X-Force-Overwrite: true to override.`;
  }
  return null;
}

function send(res, status, body, headers = {}) {
  res.writeHead(status, headers);
  res.end(body);
}

async function ensureDataFile(dataFile, seedFile) {
  if (await exists(dataFile)) return;
  await mkdir(dirname(dataFile), { recursive: true });
  await copyFile(seedFile, dataFile);
}

async function handleApiData(req, res, dataFile, seedFile) {
  if (req.method === 'GET') {
    await ensureDataFile(dataFile, seedFile);
    const body = await readFile(dataFile, 'utf-8');
    return send(res, 200, body, { 'content-type': 'application/json; charset=utf-8' });
  }
  if (req.method === 'POST') {
    let body;
    try {
      body = await readBody(req, MAX_DATA_BYTES);
    } catch (err) {
      if (err.code === 'PAYLOAD_TOO_LARGE') {
        return send(res, 413, JSON.stringify({ ok: false, error: 'Payload exceeds 5MB limit' }), { 'content-type': 'application/json; charset=utf-8' });
      }
      throw err;
    }
    const result = validateDataPayload(body);
    if (!result.ok) {
      return send(res, 400, JSON.stringify({ ok: false, error: result.error }), { 'content-type': 'application/json; charset=utf-8' });
    }
    const force = req.headers['x-force-overwrite'] === 'true';
    if (!force && await exists(dataFile)) {
      try {
        const existingRaw = await readFile(dataFile, 'utf-8');
        const lossError = detectDataLoss(result.data, existingRaw);
        if (lossError) {
          console.warn('[api/data] refused write:', lossError);
          return send(res, 409, JSON.stringify({ ok: false, error: lossError }), { 'content-type': 'application/json; charset=utf-8' });
        }
      } catch (err) {
        console.warn('[api/data] data-loss check failed:', err);
      }
    }
    await mkdir(dirname(dataFile), { recursive: true });
    if (await exists(dataFile)) {
      try {
        await copyFile(dataFile, dataFile + '.bak');
      } catch (err) {
        console.warn('[api/data] backup failed:', err);
      }
    }
    await writeFile(dataFile, body, 'utf-8');
    return send(res, 200, JSON.stringify({ ok: true }), { 'content-type': 'application/json; charset=utf-8' });
  }
  return send(res, 405, '');
}

async function serveStatic(req, res, distDir) {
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

const guessedCoverUrl = (appId) => `https://steamcdn-a.akamaihd.net/steam/apps/${appId}/library_600x900_2x.jpg`;

// Box-art URLs by app id. Newer Steam apps keep their images under a per-app hash, so the URL
// cannot be built from the app id alone; the store item API returns the real path. Any app the
// API does not answer for keeps the old guessed URL, which still works for older games.
async function fetchSteamCovers(appIds) {
  const covers = new Map(appIds.map((id) => [id, guessedCoverUrl(id)]));
  for (let i = 0; i < appIds.length; i += 50) {
    try {
      const input = {
        ids: appIds.slice(i, i + 50).map((appid) => ({ appid })),
        context: { country_code: 'US', language: 'english' },
        data_request: { include_assets: true },
      };
      const r = await fetch(`https://api.steampowered.com/IStoreBrowseService/GetItems/v1/?input_json=${encodeURIComponent(JSON.stringify(input))}`);
      if (!r.ok) continue;
      for (const item of (await r.json())?.response?.store_items ?? []) {
        const file = item.assets?.library_capsule_2x ?? item.assets?.library_capsule;
        const format = item.assets?.asset_url_format;
        if (file && format) {
          covers.set(item.appid, `https://shared.akamai.steamstatic.com/store_item_assets/${format.replace('${FILENAME}', file)}`);
        }
      }
    } catch {
      // keep the guessed URLs for this batch
    }
  }
  return covers;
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
    const coverUrl = (await fetchSteamCovers([appId])).get(appId);
    const requirementsHtml = await fetchSteamRequirements(appId);
    return send(res, 200, JSON.stringify({ appId, name, coverUrl, requirementsHtml }), { 'content-type': 'application/json; charset=utf-8' });
  } catch {
    return send(res, 502, JSON.stringify({ error: 'Steam API request failed' }), { 'content-type': 'application/json; charset=utf-8' });
  }
}

// Lists the games a Steam account owns. STEAM_API_KEY stays on the server; the browser sends only
// the account's 64-bit Steam ID. Get a key at https://steamcommunity.com/dev/apikey.
async function handleSteamLibrary(req, res) {
  const json = { 'content-type': 'application/json; charset=utf-8' };
  if (req.method !== 'GET') return send(res, 405, '');
  const key = process.env.STEAM_API_KEY;
  if (!key) return send(res, 501, JSON.stringify({ error: 'STEAM_API_KEY is not set on the server' }), json);
  const steamId = new URL(req.url, 'http://localhost').searchParams.get('steamId') ?? '';
  if (!/^\d{17}$/.test(steamId)) return send(res, 400, JSON.stringify({ error: 'steamId must be the 17-digit Steam ID' }), json);
  try {
    const query = new URLSearchParams({ key, steamid: steamId, include_appinfo: '1', include_played_free_games: '1', format: 'json' });
    const r = await fetch(`https://api.steampowered.com/IPlayerService/GetOwnedGames/v1/?${query}`);
    if (r.status === 401 || r.status === 403) return send(res, 502, JSON.stringify({ error: 'Steam rejected the API key' }), json);
    if (!r.ok) return send(res, 502, JSON.stringify({ error: `Steam returned ${r.status}` }), json);
    const games = (await r.json())?.response?.games;
    // Steam answers with an empty object when the profile hides its game list.
    if (!Array.isArray(games)) {
      return send(res, 502, JSON.stringify({ error: 'Steam returned no games. Set "Game details" to Public in the Steam profile privacy settings.' }), json);
    }
    const covers = await fetchSteamCovers(games.map((g) => g.appid));
    return send(res, 200, JSON.stringify({ games: games.map((g) => ({ appId: g.appid, name: g.name, coverUrl: covers.get(g.appid) })) }), json);
  } catch {
    return send(res, 502, JSON.stringify({ error: 'Steam API request failed' }), json);
  }
}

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

let generating = false; // one Claude run at a time: each run spends the owner's quota

// A page on another site can send a write here from the user's browser. Sec-Fetch-Site and Origin
// name such a request; requiring JSON forces a CORS preflight, which this server never approves.
// shortcut: a DNS-rebinding page passes (its Origin equals its Host); the hosted server needs a login.
function refuseCrossSite(req, res) {
  const json = { 'content-type': 'application/json; charset=utf-8' };
  const site = req.headers['sec-fetch-site'];
  const origin = req.headers.origin;
  let originHost = null;
  if (origin) { try { originHost = new URL(origin).host; } catch { originHost = ''; } }
  if ((site && site !== 'same-origin' && site !== 'none') || (originHost !== null && originHost !== req.headers.host)) {
    send(res, 403, JSON.stringify({ error: 'Cross-site request refused' }), json);
    return true;
  }
  if (!String(req.headers['content-type'] ?? '').toLowerCase().startsWith('application/json')) {
    send(res, 415, JSON.stringify({ error: 'Content-Type must be application/json' }), json);
    return true;
  }
  return false;
}

async function handleGenerateTemplate(req, res, run) {
  if (req.method !== 'POST') return send(res, 405, '');
  let body;
  try {
    body = JSON.parse(await readBody(req, 8 * 1024 * 1024)); // a 5 MB photo as base64, plus the other fields
  } catch {
    return send(res, 400, JSON.stringify({ error: 'Invalid request body' }), { 'content-type': 'application/json; charset=utf-8' });
  }
  // The browser cancels a generation by dropping the request; that stops the Claude run.
  const cancelled = new AbortController();
  res.on('close', () => { if (!res.writableEnded) cancelled.abort(); });
  // The lock covers only the Claude run, and is taken after the body is read, so a slow upload
  // cannot hold it. generateSvg validates before its first await.
  if (generating) return send(res, 429, JSON.stringify({ error: 'Another drawing is being generated. Try again when it finishes.' }), { 'content-type': 'application/json; charset=utf-8' });
  generating = true;
  let result;
  try {
    result = await generateSvg(body, run, cancelled.signal);
  } finally {
    generating = false;
  }
  if (cancelled.signal.aborted) return;
  return send(res, result.status, JSON.stringify(result.body), { 'content-type': 'application/json; charset=utf-8' });
}

/**
 * Handles every /api/ route. Returns false for any other URL so the caller can serve it.
 * Used by createServer below and mounted as middleware by rack-manager/vite.config.ts in dev.
 * `generate` replaces the Claude call in tests.
 */
export function createApiHandler({ dataFile, seedFile, generate }) {
  return async (req, res) => {
    const url = req.url ?? '/';
    if (!url.startsWith('/api/')) return false;
    try {
      if (req.method !== 'GET' && req.method !== 'HEAD' && refuseCrossSite(req, res)) return true;
      if (url === '/api/data' || url.startsWith('/api/data?')) {
        await handleApiData(req, res, dataFile, seedFile);
      } else if (url === '/api/steam-search' || url.startsWith('/api/steam-search?')) {
        await handleSteamSearch(req, res);
      } else if (url.startsWith('/api/steam-library?')) {
        await handleSteamLibrary(req, res);
      } else if (url === '/api/steam-backfill') {
        await handleSteamBackfill(req, res);
      } else if (url === '/api/templates/generate') {
        await handleGenerateTemplate(req, res, generate);
      } else {
        send(res, 404, '');
      }
    } catch (err) {
      console.error('[server] error', err);
      if (!res.headersSent) send(res, 500, 'Internal Server Error');
    }
    return true;
  };
}

export async function createServer({ dataDir, distDir, seedFile, port = 8080, generate }) {
  const api = createApiHandler({ dataFile: join(dataDir, 'rack-data.json'), seedFile, generate });

  const server = createHttpServer(async (req, res) => {
    try {
      if (await api(req, res)) return;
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
