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

test('POST /api/data rejects malformed JSON with 400', async () => {
  const res = await fetch(`${baseUrl}/api/data`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: 'not json',
  });
  assert.equal(res.status, 400);
  const body = await res.json();
  assert.match(body.error, /not valid JSON/);
});

test('POST /api/data rejects payload missing required keys with 400', async () => {
  const res = await fetch(`${baseUrl}/api/data`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ rack: { totalU: 1, slots: [] }, devices: {} }),
  });
  assert.equal(res.status, 400);
  const body = await res.json();
  assert.match(body.error, /Missing required key/);
});

test('POST /api/data refuses a write that would drop 3+ entries (409) without force header', async () => {
  // Seed disk with 4 devices first, using force header to bypass any guard.
  const seeded = {
    rack: { totalU: 12, slots: [] },
    devices: { a: {}, b: {}, c: {}, d: {} },
    games: {},
    components: {},
  };
  const seed = await fetch(`${baseUrl}/api/data`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-force-overwrite': 'true' },
    body: JSON.stringify(seeded),
  });
  assert.equal(seed.status, 200);

  // Now try to overwrite with a payload that drops all 4 — should be refused.
  const empty = {
    rack: { totalU: 12, slots: [] },
    devices: {},
    games: {},
    components: {},
  };
  const refused = await fetch(`${baseUrl}/api/data`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(empty),
  });
  assert.equal(refused.status, 409);
  const refusedBody = await refused.json();
  assert.match(refusedBody.error, /would drop 4 entries/);

  // Same payload with force header succeeds.
  const forced = await fetch(`${baseUrl}/api/data`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-force-overwrite': 'true' },
    body: JSON.stringify(empty),
  });
  assert.equal(forced.status, 200);
});

test('POST /api/data writes a .bak file alongside the data file', async () => {
  // Re-seed with non-trivial content so there is something to back up.
  await fetch(`${baseUrl}/api/data`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-force-overwrite': 'true' },
    body: JSON.stringify({ rack: { totalU: 12, slots: [] }, devices: { x: {} }, games: {}, components: {} }),
  });
  // Second write triggers backup.
  await fetch(`${baseUrl}/api/data`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-force-overwrite': 'true' },
    body: JSON.stringify({ rack: { totalU: 12, slots: [] }, devices: { x: {}, y: {} }, games: {}, components: {} }),
  });
  const bak = await readFile(join(dataDir, 'rack-data.json.bak'), 'utf-8');
  const parsed = JSON.parse(bak);
  assert.deepEqual(Object.keys(parsed.devices), ['x']);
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

test('GET /api/steam-search returns null when term missing', async () => {
  const res = await fetch(`${baseUrl}/api/steam-search`);
  assert.equal(res.status, 200);
  assert.equal(await res.text(), 'null');
});

test('GET /api/steam-search returns appId/name/coverUrl for a known term', async () => {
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

test('POST /api/steam-backfill returns enriched requirements per game', async () => {
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (url, init) => {
    const u = String(url);
    if (u.includes('/api/storesearch/')) {
      return new Response(JSON.stringify({ items: [{ id: 999 }] }), { status: 200 });
    }
    if (u.includes('/api/appdetails')) {
      return new Response(JSON.stringify({ '999': { success: true, data: { pc_requirements: { minimum: 'm', recommended: 'r' } } } }), { status: 200 });
    }
    return realFetch(url, init);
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
