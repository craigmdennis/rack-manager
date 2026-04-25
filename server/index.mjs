import { createServer as createHttpServer } from 'node:http';
import { readFile, writeFile, mkdir, stat, copyFile } from 'node:fs/promises';
import { join, dirname, extname, normalize, sep } from 'node:path';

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
    const body = await readBody(req);
    await mkdir(dirname(dataFile), { recursive: true });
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

export async function createServer({ dataDir, distDir, seedFile, port = 8080 }) {
  const dataFile = join(dataDir, 'rack-data.json');

  const server = createHttpServer(async (req, res) => {
    try {
      const url = req.url ?? '/';
      if (url === '/api/data' || url.startsWith('/api/data?')) {
        return await handleApiData(req, res, dataFile, seedFile);
      }
      if (url === '/api/steam-search' || url.startsWith('/api/steam-search?')) {
        return await handleSteamSearch(req, res);
      }
      if (url === '/api/steam-backfill') {
        return await handleSteamBackfill(req, res);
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
