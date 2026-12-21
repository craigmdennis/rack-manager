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
let fakeClaude = async () => '';

before(async () => {
  workDir = await mkdtemp(join(tmpdir(), 'rack-server-'));
  dataDir = join(workDir, 'data');
  distDir = join(workDir, 'dist');
  seedFile = join(workDir, 'initial-data.json');
  await mkdir(distDir, { recursive: true });
  await writeFile(join(distDir, 'index.html'), '<html><body>app</body></html>');
  await writeFile(join(distDir, 'asset.js'), 'console.log("hi");');
  await writeFile(seedFile, JSON.stringify({ rack: { totalU: 12, slots: [] }, devices: {}, games: {}, components: {} }));

  const server = await createServer({ dataDir, distDir, seedFile, port: 0, generate: (prompt, image, signal) => fakeClaude(prompt, image, signal) });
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
    if (u.includes('IStoreBrowseService/GetItems')) return new Response('{}', { status: 200 }); // no asset data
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

test('POST /api/steam-backfill refuses a body that is not a list', async () => {
  const res = await fetch(`${baseUrl}/api/steam-backfill`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' });
  assert.equal(res.status, 400);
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

const photo = { mediaType: 'image/png', data: Buffer.from('png-bytes').toString('base64') };
// Sends the photo unless the body sets `image` itself.
const generate = (body, signal) => fetch(`${baseUrl}/api/templates/generate`, {
  signal,
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ image: photo, ...body }),
});

test('POST /api/templates/generate returns the SVG from Claude output, without surrounding text', async () => {
  let seenPrompt;
  let seenImage;
  fakeClaude = async (prompt, image) => {
    seenPrompt = prompt;
    seenImage = image;
    return 'Here you go:\n```svg\n<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 81"><rect/></svg>\n```';
  };
  const res = await generate({ productName: 'Dell R740', uSize: 2 });
  assert.equal(res.status, 200);
  assert.equal((await res.json()).svg, '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 81"><rect/></svg>');
  assert.match(seenPrompt, /Dell R740/);
  assert.match(seenPrompt, /viewBox: 0 0 400 81/);
  assert.deepEqual(seenImage, photo);
});

test('POST /api/templates/generate rejects bad requests before calling Claude', async () => {
  let called = false;
  fakeClaude = async () => { called = true; return ''; };
  for (const body of [{ uSize: 1 }, { productName: 'x'.repeat(121), uSize: 1 }, { productName: 'x', uSize: 0 }, { productName: 'x', uSize: 11 }, { productName: 'x', uSize: 1.5 },
    { productName: 'x', uSize: 1, image: undefined }, { productName: 'x', uSize: 1, image: { mediaType: 'image/svg+xml', data: 'AAAA' } },
    { productName: 'x', uSize: 1, image: { mediaType: 'image/png', data: 'not base64!' } }, { productName: 'x', uSize: 1, image: { mediaType: 'image/png', data: 'A'.repeat(7 * 1024 * 1024) } }]) {
    assert.equal((await generate(body)).status, 400);
  }
  assert.equal(called, false);
});

test('POST /api/templates/generate rejects output with no SVG, a wrong viewBox, or too many bytes', async () => {
  for (const output of [
    'I cannot draw that.',
    '<svg viewBox="0 0 400 40.5"></svg>', // 1U viewBox for a 2U request
    `<svg viewBox="0 0 400 81">${'<rect/>'.repeat(20000)}</svg>`,
  ]) {
    fakeClaude = async () => output;
    const res = await generate({ productName: 'x', uSize: 2 });
    assert.equal(res.status, 502);
    assert.ok((await res.json()).error);
  }
});

test('every /api write refuses cross-site and non-JSON requests before acting', async () => {
  let ran = false;
  fakeClaude = async () => { ran = true; return '<svg/>'; };
  const before = await (await fetch(`${baseUrl}/api/data`)).text();
  const bodies = {
    '/api/templates/generate': { image: photo, productName: 'X', uSize: 1 },
    '/api/data': { rack: { totalU: 3 }, devices: {}, games: {}, components: {} },
    '/api/steam-backfill': [],
  };
  for (const [path, body] of Object.entries(bodies)) {
    const post = (headers) => fetch(`${baseUrl}${path}`, { method: 'POST', headers: { 'x-force-overwrite': 'true', ...headers }, body: JSON.stringify(body) });
    assert.equal((await post({ 'content-type': 'application/json', 'sec-fetch-site': 'cross-site' })).status, 403, path);
    assert.equal((await post({ 'content-type': 'application/json', origin: 'https://other.example' })).status, 403, path);
    assert.equal((await post({ 'content-type': 'text/plain' })).status, 415, path);
  }
  assert.equal(ran, false);
  assert.equal(await (await fetch(`${baseUrl}/api/data`)).text(), before);
});

test('POST /api/templates/generate runs one generation at a time and frees the lock afterwards', async () => {
  let release;
  fakeClaude = () => new Promise((resolve) => { release = () => resolve('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 40.5"/>'); });
  const first = generate({ productName: 'X', uSize: 1 });
  while (!release) await new Promise((r) => setTimeout(r, 5));
  assert.equal((await generate({ productName: 'Y', uSize: 1 })).status, 429);
  release();
  await first;
  fakeClaude = async () => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 40.5"/>';
  assert.notEqual((await generate({ productName: 'Z', uSize: 1 })).status, 429);
});

test('POST /api/templates/generate stops the Claude run when the browser cancels the request', async () => {
  let started;
  const running = new Promise((resolve) => { started = resolve; });
  const stopped = new Promise((resolve) => {
    fakeClaude = (_prompt, _image, signal) => new Promise((_, reject) => {
      started();
      signal.addEventListener('abort', () => { resolve(true); reject(new Error('aborted')); });
    });
  });
  const browser = new AbortController();
  const request = generate({ productName: 'x', uSize: 1 }, browser.signal).catch((e) => e.name);
  await running;
  browser.abort();
  assert.equal(await request, 'AbortError');
  assert.equal(await stopped, true);
});

test('POST /api/templates/generate reports 501 when the claude CLI is missing', async () => {
  fakeClaude = async () => { throw Object.assign(new Error('The claude CLI is not installed on this server'), { code: 'ENOENT' }); };
  const res = await generate({ productName: 'x', uSize: 1 });
  assert.equal(res.status, 501);
});

test('POST /api/data accepts schema version 2 and counts templates in the data-loss guard', async () => {
  const v2 = (templates) => ({ schemaVersion: 2, rack: { totalU: 12 }, devices: {}, games: {}, components: {}, templates });
  const post = (payload, headers = {}) => fetch(`${baseUrl}/api/data`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...headers },
    body: JSON.stringify(payload),
  });
  assert.equal((await post(v2({ a: {}, b: {}, c: {} }), { 'x-force-overwrite': 'true' })).status, 200);
  assert.equal((await post(v2({}))).status, 409);
  assert.equal((await post({ rack: {}, devices: {}, games: {}, components: {} })).status, 400);
});

test('GET /api/steam-library lists owned games and keeps the API key on the server', async () => {
  const realFetch = globalThis.fetch;
  const realKey = process.env.STEAM_API_KEY;
  const library = (id) => fetch(`${baseUrl}/api/steam-library?steamId=${id}`);
  let steamUrl;
  let steamBody = { response: { games: [{ appid: 10, name: 'Ten' }, { appid: 20, name: 'Twenty' }] } };
  globalThis.fetch = async (url) => {
    // App 10 has a hashed asset path; app 20 is missing from the answer and keeps the guessed URL.
    if (String(url).includes('IStoreBrowseService/GetItems')) {
      return new Response(JSON.stringify({ response: { store_items: [{ appid: 10, assets: { asset_url_format: 'steam/apps/10/${FILENAME}?t=1', library_capsule_2x: 'abc/library_capsule_2x.jpg' } }] } }), { status: 200 });
    }
    if (!String(url).includes('GetOwnedGames')) return realFetch(url);
    steamUrl = String(url);
    return new Response(JSON.stringify(steamBody), { status: 200 });
  };
  try {
    delete process.env.STEAM_API_KEY;
    assert.equal((await library('76561197960287930')).status, 501);

    process.env.STEAM_API_KEY = 'secret-key';
    assert.equal((await library('not-an-id')).status, 400);

    const res = await library('76561197960287930');
    assert.equal(res.status, 200);
    const text = await res.text();
    assert.deepEqual(JSON.parse(text).games, [
      { appId: 10, name: 'Ten', coverUrl: 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/10/abc/library_capsule_2x.jpg?t=1' },
      { appId: 20, name: 'Twenty', coverUrl: 'https://steamcdn-a.akamaihd.net/steam/apps/20/library_600x900_2x.jpg' },
    ]);
    assert.ok(!text.includes('secret-key'));
    assert.match(steamUrl, /key=secret-key/);
    assert.match(steamUrl, /steamid=76561197960287930/);

    steamBody = { response: {} }; // private profile
    const hidden = await library('76561197960287930');
    assert.equal(hidden.status, 502);
    assert.match((await hidden.json()).error, /Public/);
  } finally {
    globalThis.fetch = realFetch;
    if (realKey === undefined) delete process.env.STEAM_API_KEY; else process.env.STEAM_API_KEY = realKey;
  }
});
