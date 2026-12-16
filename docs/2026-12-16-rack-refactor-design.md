# Rack Refactor Design

**Date:** 2026-12-16
**Status:** Approved 2026-12-16 and implemented. Deviations are marked "As built".

## Intent

Rack dragging has been rewritten four times (`rack-manager/BUGS.md`) and still misbehaves. Each
rewrite changed pointer handling; the layout rule was never specified. This design specifies the
rule, tests it exhaustively, and removes the structural causes of the other defects: two lists that
must agree (`Rack.slots` and `devices`), SVG selection by regular expression, a duplicated server,
and a 676-line store. It also adds in-app generation of device SVGs by Claude.

## Goals

1. Dragging a device is correct in every reachable state: devices stay inside the rack, sit on
   whole-U positions, never overlap, and neighbours slide away predictably.
2. The layout rule is one pure function with an exhaustive test.
3. One data model (schema version 2) that a hosted server can own.
4. A user adds a device and has Claude generate its front-panel SVG from inside the app.
5. The app runs locally with `npm run dev`, and the existing Docker image keeps working.
6. Less code than today.

## Non-goals

- A framework change. Vite, React 19, TypeScript, Tailwind 4 and Zustand stay.
- Redesign of the Games view or the Components view.
- Authentication, multi-user editing, or a database. The data file stays one JSON document.
- Converting the 13 hand-written SVG templates to data.

## Anti-goals

- A fifth drag rewrite that patches pointer handling without a specified layout rule.
- A device position that can differ between the drag preview and the committed drop.
- Generated SVG markup reaching the DOM unsanitised.

## Approaches

### Rack dragging

| Approach | Trade-off |
|---|---|
| **A. Hand-written pointer hook plus a pure layout function (chosen)** | About 80 lines of pointer code to own. One event maps to one desired U; no library transform to reconcile with the layout. |
| B. `@dnd-kit/react` sensors with `RestrictToVerticalAxis`, `RestrictToElement` and `SnapModifier` | Keyboard and touch sensors come with the library. The library is at 0.3.2, the snap size is in pixels while 1U is responsive, and three of the four earlier rewrites failed on reconciling dnd-kit transforms with a changing layout. |
| C. `react-grid-layout` with one column | Supplies 2D layout, resizing and breakpoints that the rack does not use. Its collision handling either pushes neighbours or snaps back; it has no minimum-movement rule, and its `moveElement` helper is deprecated. |

All three need the same layout function; no library supplies it. Approach A adds the least code
around that function. `@dnd-kit/react` stays for the Components board, where dropping a card on a
column is the library's standard case.

### Device SVGs

| Approach | Trade-off |
|---|---|
| **A. Generated SVG stored as sanitised markup in the data file; hand-written templates stay as React components (chosen)** | Two render paths. Works in a hosted build with no redeploy. |
| B. Claude writes a `.tsx` template file into the repository | One render path. Fails in a hosted build, which cannot add code at run time. |
| C. Convert every template to stored markup | One render path. The existing templates contain logic (port counts read from `productName`) that markup cannot express. |

## Design

### 1. Layout rule

New file `rack-manager/src/lib/rack-layout.ts` replaces `rack-manager/src/lib/rack-preview.ts`.

A layout is a list of `{ id, startU, uSize }`. Positions are whole numbers from 1 to `totalU`.

```ts
// Every start position the dragged device can take, with the layout each one produces.
validMoves(layout, totalU, draggedId): Map<number /* targetU */, Layout>

// The valid target nearest to desiredU; ties go to the target nearer the device's current startU.
nearestMove(layout, totalU, draggedId, desiredU): Layout
```

U1 is the top row. "Above" means a smaller U number. The dragged device's committed position is
its origin.

For one target U, the result is computed as follows.

1. The dragged device occupies `targetU` to `targetU + uSize - 1`. The target is invalid if that
   range leaves the rack.
2. The other devices keep their order and are never pushed away from the origin.
   - Dragging down (`targetU > origin`): a device is *passed* if it started below the origin and
     its `startU` is less than `targetU + uSize`. Passed devices go above the dragged device. They
     are placed from the last to the first, each at `min(old, limit - ownSize)`, where `limit` is
     the start of the device placed before it (first `limit`: `targetU`).
   - Dragging up (`targetU < origin`) is the mirror: a device is passed if it started above the
     origin and its last U is `targetU` or greater. Passed devices go below the dragged device.
     They are placed from the first to the last, each at `max(old, limit)`, where `limit` is one
     past the last U of the device placed before it (first `limit`: `targetU + uSize`).
   - Every other device keeps its position.
3. The target is invalid if a passed device leaves the rack or overlaps a device that keeps its
   position.

Consequences:

- The function always computes from the committed layout, so one target gives one result.
- The origin is a valid target in every valid layout, so `nearestMove` always returns a layout.
  For an invalid committed layout (see `normalizeLayout`), `nearestMove` returns it unchanged.
- Dragging into empty space moves nothing else.
- A passed device moves into the space the dragged device left, and only as far as it must.
- Two adjacent devices of any size swap when one is dragged past the other.
- A passed device may also use free space that was already beside the origin. With U1-3 empty,
  a 1U device at U4 and a 4U device at U5-8, target U5 is valid and puts the 4U device at U1-4.
- A 1U device at U1 above a 4U device at U2-5 has valid targets U1 and U5, and nothing between.
  `nearestMove` switches between them when the pointer is nearer to U5, which is the midpoint of
  the 4U device. The same holds in a full rack and in a rack with free space.
- A device is never pushed into free space on the far side. To open a gap in the middle of the
  rack, the user drags the devices that bound it.

*(Design call: this rule was chosen over "minimum total movement with pushing in either
direction". `rack-manager/BUGS.md` records three earlier requests that the chosen rule satisfies
and pushing contradicts: "Displaced devices not compacting into vacated gaps", "Small device
displaces large device too early", and "Displaced devices compact too aggressively". The entry
"Items displaced too early during drag" (floor/ceil thresholds) is superseded by the
nearest-valid-target rule.)*

```ts
// Repairs a layout that has overlaps or devices outside the rack: devices are placed top-down in
// startU order, each at max(old, end of previous + 1); totalU grows if the last device needs it.
normalizeLayout(layout, totalU): { layout: Layout, totalU: number }
```

`normalizeLayout` runs in the migration and whenever data is loaded. Two existing holes that
produce invalid layouts are closed: `setTotalU` rejects a value below the lowest occupied U
(today it compares against the sum of sizes), and a `uSize` edit in `DetailSheet.tsx` is rejected
with a message when the larger device does not fit at its position.

`compactRack` and the "does a new device fit at U n" check in `DetailSheet.tsx` use the same file.

### 2. Layout tests

`rack-manager/src/lib/rack-layout.test.ts`:

- **Exhaustive check.** Generate every layout for racks of 1U to 6U with devices of 1U to 3U.
  For every device and every target U from 0 to `totalU + 1`, assert:
  - out-of-range targets are invalid;
  - a valid result has the dragged device at the target, no overlaps, every device inside
    `1..totalU`, whole-number positions, and the other devices in their original order;
  - a device that is not passed keeps its position, and a passed device moves only toward the
    origin;
  - the result equals the one found by an independent brute-force search: among all placements
    that satisfy the assertions above, the one with the least total movement. A target is invalid
    exactly when that search finds none.
- **Named cases** for each consequence listed in section 1, plus the scenarios in
  `rack-manager/BUGS.md` that concern displacement.
- `nearestMove`: clamps below 1 and above the rack, and resolves ties toward the current position.
- `normalizeLayout`: every generated layout with injected overlaps and out-of-rack devices comes
  out valid, and a valid layout comes out unchanged.

### 3. Drag interaction

New hook `rack-manager/src/components/Rack/useRackDrag.ts` replaces `RackDragProvider.tsx` and
`RackDragContext.ts`. No context: `RackView.tsx` calls the hook and passes values down.

- `pointerdown` on a device calls `setPointerCapture`. Dragging starts after 5 px of movement; a
  shorter press is a click and selects the device.
- On `pointermove`, `desiredU = round((clientY - grabOffsetY - gridTop) / pixelsPerU) + 1`, with
  the grid rectangle measured on each event. A pure helper computes this and has a unit test.
  The hook stores `nearestMove(...)` as the preview when the target changes.
- The dragged device follows the pointer vertically through a CSS transform, clamped to the rack.
  The fixed-position portal overlay is removed. A dashed outline marks the target position.
- Other devices render at committed grid rows and slide to preview positions with the existing
  200 ms transform transition.
- `pointerup` commits the preview layout through one store action, `setLayout`. The position of
  the pointer at release has no effect on whether the drop commits.
- `pointercancel` and Escape discard the preview.
- Devices have `touch-action: none`.
- Keyboard: a focused device moves to the next valid target with ArrowUp or ArrowDown and commits
  immediately. Next to a neighbour, one press swaps the two.

The hook has no automated test. Section 9 lists the manual checks.

### 4. Data model, schema version 2

```ts
interface Device {
  id: string; name: string; productName: string; type: DeviceType;
  uSize: number;
  startU: number;            // moved from Rack.slots
  templateId: string | null; // built-in template id, generated template id, or null for fallback
  system: SystemInfo | null;
}
interface Rack { totalU: number }
interface SvgTemplate {      // generated by Claude
  id: string; productName: string; uSize: number; svg: string; createdAt: string;
}
interface AppData {
  schemaVersion: 2;
  rack: Rack;
  devices: Record<string, Device>;
  games: Record<string, Game>;
  components: Record<string, Component>;
  templates: Record<string, SvgTemplate>;
}
```

Migration from version 1, in `rack-manager/src/store/migrate.ts`:

- `startU` comes from the device's slot. A device with no slot is placed at the first free
  position; if none exists, `totalU` grows to fit it. A slot with no device is dropped.
- `templateId` is the id that `matchTemplate(productName)` returns today, or `null` for fallback.
- `templates` starts empty.
- The result passes through `normalizeLayout`.

`rack-manager/src/data/initial-data.json` is rewritten as version 2. The server's payload
validation accepts version 2 and counts `templates` in its data-loss check. The server
keeps accepting a version 1 payload, so a browser tab with an old cached client cannot be locked
out. A version 1 file on disk is migrated in memory on each load; the file becomes version 2 at
the user's next edit, through the normal save. No extra write happens on load, which keeps the
fix recorded in `rack-manager/BUGS.md` under "Boot on a fresh origin overwrites server data with
seed".

### 5. SVG templates

- `rack-manager/src/components/SVG/templates/index.ts` exports `BUILT_IN_TEMPLATES`, a table of
  `id -> { label, Component }`. The `switch` in `generator.tsx` is deleted.
- *As built:* `matcher.ts` is kept as a pure file that suggests a template id from a product name.
  It is used in two places only: the version 1 migration, and the default selection in the device
  form. Keeping it separate lets the migration run without importing React components.
  Rendering reads `device.templateId`.
- `DeviceSVG` renders, in order: the built-in component for `templateId`; the generated template
  for `templateId`, sanitised with DOMPurify's SVG profile; the fallback template.
- Generated markup may contain the token `{{name}}`, replaced with the HTML-escaped device name
  before sanitising.
- The shelf check in `RackDevice.tsx` reads `templateId === 'shelf'`.
- The device form in `DetailSheet.tsx` gains a template picker (built-in templates, generated
  templates, and "Generate with Claude"). Built-in templates draw at any height. A generated
  template has one `uSize`; the picker lists only generated templates whose `uSize` equals the
  device's, and editing a device's `uSize` to a different value sets `templateId` to `null`.

### 6. SVG generation

- `POST /api/templates/generate` with `{ productName, uSize }` returns `{ svg }`.
- The server calls one function, `generateSvg(productName, uSize)`, in `server/generate-svg.mjs`.
  *As built:* the local implementation spawns `claude -p --model <RACK_SVG_MODEL>` with an
  argument array (no shell), the prompt on stdin, a dedicated system prompt, no tools, no user
  settings and no MCP servers, a 120 second timeout, and the temporary directory as working
  directory.
  `RACK_SVG_MODEL` defaults to `sonnet`. A hosted deployment later replaces this one function
  with a call to the Claude API; that implementation is out of scope.
- The prompt states the drawing rules from `.claude/skills/create-svg-template/SKILL.md`: a
  `viewBox` of `0 0 400 <contentHeight(uSize)>`, only the text printed on the panel in the photo (no name label; changed 2026-12-16), no scripts, no external
  references, output of the `<svg>` element only.
- The server rejects a result that does not start with `<svg`, exceeds 100 KB, or has a different
  `viewBox`. `productName` is limited to 120 characters and `uSize` to 1 to 10.
- If the `claude` binary is missing, the endpoint returns 501 with a message, and the form shows
  it. The Docker image does not contain the binary, so generation is local-only for now.
- The form shows the returned SVG as a preview. Saving the device stores the template in
  `templates` and sets `templateId`. *(Design call: the template is saved with the device, so a
  discarded form leaves no orphan template.)*

### 7. One server

`rack-manager/vite.config.ts` mounts the request handler exported by `server/index.mjs` as
middleware. The duplicated handlers in `vite.config.ts` are deleted. Dev data stays at
`rack-manager/data/rack-data.json`.

### 8. Store

`rack-manager/src/store/store.ts` is split into `store.ts` (state and actions), `persistence.ts`
(load, save, server sync) and `migrate.ts`. `moveDevice` is replaced by `setLayout`. The server
file is the source of truth; localStorage is a cache used until the server responds or when it is
unreachable. Saving is unchanged: each edit writes localStorage and POSTs the whole document
without waiting. Edits made while the server is unreachable are replaced by the server's copy at
the next successful load; syncing offline edits is a non-goal. Behaviour recorded in `rack-manager/BUGS.md` under "Boot on a fresh origin overwrites
server data with seed" is kept.

Deleted as unused: `buildRackSegments` gap segments, `CELL_H`-era exports in `rack-constants.ts`
that nothing imports, `RackDragContext.ts`, the portal overlay.

### 9. Verification

- `npm run test`, `npm run lint` and `npm run build` pass in `rack-manager/`; `server/` tests pass.
- Manual checks in the browser, run by the user:
  1. Drag a device into empty space; nothing else moves.
  2. Drag a device past an adjacent device of a different size; the two swap.
  3. Drag a 1U device across a 4U device; the swap happens at the 4U device's midpoint, in a
     rack with space and in a full rack.
  4. Drag past the top and the bottom of the rack; the device stops at U1 and at the last U.
  5. Release the pointer outside the rack; the previewed layout is committed.
  6. Press Escape during a drag; the layout is unchanged.
  7. Scroll the page during a drag; the device stays under the pointer.
  8. Drag on a touch device; the page does not scroll.
  9. Move a focused device with the arrow keys.
  10. Generate an SVG for a new device, save, reload; the SVG persists.
  11. Load a version 1 `rack-data.json`; every device keeps its position and its SVG.

### 10. Devices in storage (added 2026-12-16)

A device can exist outside the rack. `Device.startU` is `number | null`; `null` means in storage.
`racked(devices)` in `rack-layout.ts` returns the devices that have a position, and every layout
call uses it. A stored device keeps its components, game assignments and drawing.

- The device panel has "Remove from rack" and "Add to rack" next to Delete. "Add to rack" uses the
  first free position that fits, or shows the existing "Compact rack to make room" message.
- The rack view lists stored devices under the rack in an "In Storage" section; clicking one opens
  the device panel.
- A stored device's U size is not checked against the rack until it is added back.
- Delete is unchanged and permanent; its confirmation text now says so.

### 11. Steam library sync (added 2026-12-16)

- `GET /api/steam-library?steamId=<17 digits>` calls Steam's `IPlayerService/GetOwnedGames/v1` with
  `STEAM_API_KEY` from the server's environment and returns `{ games: [{ appId, name }] }`. The key
  never reaches the browser. Without the key the route returns 501; a private game list returns 502
  with instructions.
- In dev, `vite.config.ts` loads `rack-manager/.env` (gitignored) into the server's environment.
- Settings has a "Steam library" row: Steam ID field (remembered in localStorage) and a Sync button.
- `syncSteamLibrary` adds each owned game that is missing, matched by Steam app id. A game added
  by hand with the same name is linked to its app id and kept. Sync never removes a game.
- The requirements backfill now handles 25 games per call, because the server asks the Steam
  store once per game.

### 12. Game cards as disc cases (added 2026-12-16)

`GameCard.tsx` draws each game as a plastic disc case in CSS: dark shell, hinge on the left, the
cover as an insert behind a reflective sleeve, and a thumb notch on the opening edge.

### 13. Reference photo for generation (added 2026-12-16)

`POST /api/templates/generate` requires `image: { mediaType, data }`: a PNG, JPEG, WebP or GIF photo
of the front panel as base64, at most 5 MB. The device form reads the chosen file in the browser and
sends it with the request. The server passes it to `claude -p` on stdin as a stream-json user message
and keeps no copy; the form clears the file once the SVG arrives. A first version downloaded a photo
from a URL; the upload replaced it, which also removed the server-side fetch of user-supplied URLs.

In the device form, "Front Panel" is one bordered group: the drawing dropdown, an "or" divider, then
the photo chooser beside the "Generate with Claude" button. The preview sits under the group.

### 14. Rack fits the window (added 2026-12-16)

The rack view has two sizes, toggled by a button beside "Add Device" and remembered in localStorage.
"Fit" (the default) sets the rack's width from the scroll area's height (`100cqh`, a container query
unit) and the rack's fixed aspect ratio, so every U is visible without scrolling; the width stays
between 200px and 500px. "Zoom in" is the earlier fixed 500px width, which scrolls. The drag hook
measures the grid on each pointer event, so dragging works at either size.

### 15. Real rack proportions (added 2026-12-16)

One drawing unit is about 1.1 mm, from the 19-inch standard: 482.6 mm across the rails, about 440 mm
of device face between the mounting ears, 44.45 mm per U. The rack is 440 units wide (two 20-unit
rails and the 400-unit device face) and 40.5 units per U. A device drawing of n U is 400 by 40.5n
units with no gap, which is the shape of the real front panel without its ears, so a photo maps onto
the drawing at one scale. Devices are separated by a 1px hairline. The generation prompt requires
every feature to keep the photo's position, size and proportions; it has no per-brand overrides.
Generated drawings made before this change have a 400 by `48n - 4` viewBox and are stretched to the
new shape until they are regenerated.

## Order of work

Each phase leaves the app working.

1. Layout function and its tests.
2. Schema version 2, migration, store split, `setLayout`.
3. `useRackDrag` and `RackView.tsx`.
4. Template registry and picker.
5. Single server, then the generation endpoint and form.

## Left to the builder

- Exact prompt wording for generation. *As built:* `claude -p` runs with no tools, so no web search.
- Visual styling of the target outline and the template picker.
- File layout inside `server/` beyond the two files named.
