// Generates a rack device front-panel SVG with Claude.
//
// Locally this runs the `claude` CLI in print mode. To host the app without the CLI, replace
// `runClaude` with a call to the Claude API; nothing else in this file depends on the CLI.

import { spawn } from 'node:child_process';
import { tmpdir } from 'node:os';

// Must match rack-manager/src/components/Rack/rack-constants.ts (SVG_W, contentHeight).
const SVG_W = 400;
const contentHeight = (uSize) => uSize * 40.5;

const MAX_SVG_BYTES = 100 * 1024;
const TIMEOUT_MS = 120_000;
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];

const SYSTEM_PROMPT = `You draw front panels of rack-mounted hardware as SVG for a rack planning app.
Reply in two parts. First a layout plan in plain text, with no angle brackets. Then one <svg>
element, with no code fences and nothing after it.

Layout plan (write it before the SVG, and use exactly its numbers in the SVG):
- List each kind of repeated feature (handle, latch, bay, port group, button, LED, vent slot) with
  its count, its number of rows and columns, and one width and height for the kind.
- For each kind, write one list of column x values and one list of row y values. Every row of the
  kind uses the same column list: the feature in column 2 of the top row and the feature in column
  2 of the bottom row have the same x. Never write a separate x list for each row.
- Where the columns look about evenly spaced in the photo, compute them as x0 + i * step with one
  step, and write x0 and step. Do the same for rows. Use uneven values only where the photo clearly
  shows a deliberate group gap, and then write each group with its own x0 and step.
- Centre the grid of a kind that spans the panel: the margin left of its first column equals the
  margin right of its last column, unless a control panel or other feature occupies one side.

Rules:
- The root element is <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 W H"> with the exact W and H given.
- Draw the real product's front panel as accurately as you can: chassis colour, ports, drive bays,
  vents, LEDs, displays, buttons, brand marks. Start with a full-size background <rect>.
- Front panel only, edge to edge. No rack ears, mounting flanges or screw holes: the app draws the rails.
- Flat, restrained style. Small details use stroke widths of 0.5 to 1. Text is 6 to 9 units,
  font-family "system-ui".
- The attached photo is the reference: reproduce the layout of the front panel it shows.
  Ignore its background, rack ears and handles. The photo may be taken at an angle; draw the panel
  flat, seen straight on.
- Draw the features that are on the panel's own surface, in the photo's position, colour and
  count: each port opening, label strip, vent, LED, button, bay, latch and handle. Count repeated
  features and draw that many.
- Draw the dominant features and leave out the rest. In order of importance: the control panel
  (power and reset buttons, LEDs, USB and audio ports), then the large features of the panel
  surface (bays, doors, latches, handles, vent or mesh areas). Leave out anything that is only
  visible through a mesh, grille or vent: fans, expansion cards, drives, cables, brackets and
  other parts inside the case. Draw a mesh or perforated area as one even pattern with nothing
  behind it.
- Repeated features are identical and regular, because they are manufactured that way. Draw every
  feature of one kind (handle, latch, bay, vent slot, button) with the same shape and the same
  size. Features in one row share exactly one y; features in one column share exactly one x.
  Where the photo shows features about equally spaced, space them exactly equally. Perspective
  and lens distortion in the photo make identical parts look different in size and spacing;
  correct for that. When the photo and this rule disagree by a small amount, this rule decides.
- Features do not overlap. Two features overlap or touch only where the photo clearly shows one
  mounted on top of the other. Keep a visible gap between neighbours.
- Keep everything true to the photo. The viewBox has the shape of the real panel face between its
  rack ears: W wide is about 440 mm, and H is 44.45 mm per U. Map the panel face in the photo onto
  the whole viewBox with one scale for x and y. A feature that is the only one of its kind keeps the
  position, size and proportions it has in the photo: a feature at 30% of the panel's width and 50% of its height sits
  at x = 0.3 * W, y = 0.5 * H. A square in the photo has equal width and height in the SVG; a round
  feature is a <circle>. Repeated features take their positions from the layout plan. Never move, enlarge,
  shrink or stretch a feature for any other reason.
- Network ports have fixed sizes, because the real connectors do. One unit is about 1.1 mm. Use
  exactly this markup for every port, changing only X and Y. The photo decides how many ports there
  are, where each one sits, and which way the RJ45 latch notch points. Never resize a port.
  - RJ45 (Ethernet), 12.7 by 10.5 units, pitch 12.7 between adjacent ports, latch notch up:
    <g transform="translate(X,Y)"><rect width="12.7" height="10.5" fill="#b8bbc0"/><path d="M1 2.2h2.5v-1.4h5.7v1.4h2.5v7.6H1z" fill="#16171a"/></g>
    Latch notch down: use the path d="M1 0.7h10.7v7.6h-2.5v1.4h-5.7v-1.4H1z" instead.
  - RJ45 orientation must match the photo, port by port. Before drawing, look at each row of RJ45
    ports in the photo separately and decide where its latch notch is: the notch is the narrow
    step in the opening's outline, and the gold contact pins are on the opposite side. Rows can
    differ; in a block two rows high the top row usually has the notch up and the bottom row has
    it down, but draw what the photo shows. Use the notch-up markup for a port whose notch is at
    the top in the photo and the notch-down markup for one whose notch is at the bottom.
  - SFP / SFP+ cage, 14.8 by 10.2 units, pitch 14.8:
    <g transform="translate(X,Y)"><rect width="14.8" height="10.2" fill="#b8bbc0"/><rect x="1" y="1" width="12.8" height="8.2" fill="#16171a"/></g>
  - The frame fill #b8bbc0 may change to the colour the photo shows around the ports. Add link LEDs
    only where the photo has them.
- Ubiquiti devices (any product named Ubiquiti, UniFi, UDM, USW, UNVR or similar): fill the panel
  background with exactly #d4d4d4, whatever shade the photo's lighting gives, so every Ubiquiti
  device in the rack has the same colour. Use no gradient on the background.
- Ubiquiti UniFi devices: when the photo shows the small square touchscreen at the left of the
  panel, draw it with exactly this markup, which has the real size and position (20 units square,
  5 units from the left edge, centred vertically; Y = (H - 20) / 2, so 10.25 for a 1U panel):
  <g transform="translate(5,Y)"><rect width="20" height="20" rx="1.6" fill="#16171c"/><circle cx="10" cy="10" r="4" fill="none" stroke="#5b9bff" stroke-width="0.7"/><circle cx="10" cy="10" r="2" fill="#3a3f4d"/></g>
  Draw nothing else in or under the display: no text, no model name, no dots.
- Text: draw only the text that is printed on the panel in the photo, such as port numbers or a
  brand mark. Add no other text: no product name, no device name, no caption, no placeholder.
- Greys: fill and stroke every black, grey, silver or white surface with one of these values, the
  nearest to the photo: #0d0e11 #121316 #16171a #1d1f23 #26282d #2d2f34 #34363b #3d4045 #46494f
  #54575d #65686f #7a7d85 #9a9da4 #abaeb4 #b8bbc0 #cbcdd1 #d4d4d4 #e4e6ea. Use no other grey.
  Coloured parts, such as LEDs, labels and blue or red accents, keep the colour from the photo.
- Dark chassis: when the panel is black or dark grey, use exactly these three greys for it,
  whatever shades the photo's lighting gives, so every dark device in the rack matches:
  #2d2f34 for the panel background, frames and raised parts such as handles, buttons and drive
  fronts; #16171a for every vent, grille, mesh, perforation, slot and recess, including the marks
  of a pattern; #46494f for outlines. Draw a pattern as #16171a marks on #2d2f34, or as #2d2f34
  marks on a #16171a area. Displays, LEDs, labels and coloured accents keep their own colours.
- Screens: draw every display, LCD, OLED or status screen as a plain filled rectangle of the size
  and position it has in the photo. Draw nothing inside it: no text, no numbers, no icons, no
  graphs, even when the photo shows them on the screen.
- No <script>, <foreignObject>, <image>, <use href> to external files, event attributes, CSS
  animations, or external URLs.`;

export function buildPrompt(productName, uSize) {
  return `Product: ${productName}\nSize: ${uSize}U\nviewBox: 0 0 ${SVG_W} ${contentHeight(uSize)}`;
}

/** Pulls the <svg> element out of model output and checks it is usable. The client also sanitises it. */
export function extractSvg(output, uSize) {
  const match = /<svg[\s\S]*<\/svg>/i.exec(output ?? '');
  if (!match) return { ok: false, error: 'Claude did not return an SVG' };
  const svg = match[0];
  if (Buffer.byteLength(svg) > MAX_SVG_BYTES) return { ok: false, error: 'Generated SVG exceeds 100 KB' };
  const viewBox = /<svg[^>]*\sviewBox\s*=\s*["']([^"']*)["']/i.exec(svg)?.[1]?.trim().split(/[\s,]+/).map(Number);
  const expected = [0, 0, SVG_W, contentHeight(uSize)];
  if (!viewBox || viewBox.length !== 4 || viewBox.some((n, i) => n !== expected[i])) {
    return { ok: false, error: `Generated SVG has the wrong viewBox (expected ${expected.join(' ')})` };
  }
  return { ok: true, svg };
}

export function validateRequest(body) {
  const productName = typeof body?.productName === 'string' ? body.productName.trim() : '';
  const uSize = body?.uSize;
  if (!productName || productName.length > 120) return { ok: false, error: 'productName must be 1 to 120 characters' };
  if (!Number.isInteger(uSize) || uSize < 1 || uSize > 10) return { ok: false, error: 'uSize must be a whole number from 1 to 10' };
  // The photo is required: without one the model draws from memory and gets less common hardware wrong.
  const mediaType = body?.image?.mediaType;
  const data = body?.image?.data;
  if (!IMAGE_TYPES.includes(mediaType) || typeof data !== 'string' || !data || !/^[A-Za-z0-9+/]+={0,2}$/.test(data)) {
    return { ok: false, error: 'A PNG, JPEG, WebP or GIF photo of the front panel is required' };
  }
  if (data.length * 0.75 > MAX_IMAGE_BYTES) return { ok: false, error: 'The photo is larger than 5 MB' };
  return { ok: true, productName, uSize, image: { mediaType, data } };
}

/**
 * Runs the claude CLI with no tools, no user settings and no MCP servers. The prompt and the photo
 * go in on stdin as one stream-json user message, so the photo is never written to disk.
 * Aborting `signal` stops the CLI.
 */
function runClaude(prompt, image, signal) {
  return new Promise((resolve, reject) => {
    const child = spawn(
      'claude',
      ['-p', '--model', process.env.RACK_SVG_MODEL ?? 'sonnet', '--system-prompt', SYSTEM_PROMPT,
        '--setting-sources', '', '--strict-mcp-config', '--tools', '',
        '--input-format', 'stream-json', '--output-format', 'stream-json', '--verbose'],
      { cwd: tmpdir(), timeout: TIMEOUT_MS, signal, stdio: ['pipe', 'pipe', 'pipe'] },
    );
    let out = '';
    let err = '';
    child.stdout.on('data', (d) => { out += d; });
    child.stderr.on('data', (d) => { err += d; });
    child.on('error', (e) => {
      reject(Object.assign(new Error(e.code === 'ENOENT' ? 'The claude CLI is not installed on this server' : e.message), { code: e.code }));
    });
    child.on('close', (code, signal) => {
      if (signal) return reject(new Error('Claude timed out'));
      if (code !== 0) return reject(new Error(`claude exited with code ${code}: ${(err || out).trim().slice(0, 300)}`));
      // stream-json prints one event per line; the answer is the `result` event.
      const result = out.split('\n').flatMap((line) => { try { return [JSON.parse(line)]; } catch { return []; } }).find((e) => e.type === 'result');
      if (!result || result.is_error) return reject(new Error(`Claude returned no result: ${String(result?.result ?? '').slice(0, 300)}`));
      resolve(result.result);
    });
    child.stdin.on('error', () => {}); // a killed child closes the pipe mid-write; 'close' reports it
    child.stdin.end(`${JSON.stringify({ type: 'user', message: { role: 'user', content: [
      { type: 'image', source: { type: 'base64', media_type: image.mediaType, data: image.data } },
      { type: 'text', text: prompt },
    ] } })}\n`);
  });
}

/** Returns { status, body } for POST /api/templates/generate. `run` is replaceable for tests. */
export async function generateSvg(requestBody, run = runClaude, signal) {
  const request = validateRequest(requestBody);
  if (!request.ok) return { status: 400, body: { error: request.error } };
  let output;
  try {
    output = await run(buildPrompt(request.productName, request.uSize), request.image, signal);
  } catch (e) {
    return { status: e.code === 'ENOENT' ? 501 : 502, body: { error: e.message } };
  }
  const result = extractSvg(output, request.uSize);
  return result.ok ? { status: 200, body: { svg: result.svg } } : { status: 502, body: { error: result.error } };
}
