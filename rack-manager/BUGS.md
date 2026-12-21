## Rack Manager — Bugs & Fixes Log

### Drag and drop positioning
- **Problem:** dnd-kit `DragOverlay` used stale `rect.current.initial` measurements, causing the overlay to "jump" away from the cursor on drag start (especially after scrolling or parent transform changes).
- **Fix:** Replaced `DragOverlay` with a manual fixed-position overlay that measures `getBoundingClientRect()` directly from the DOM at drag start, tracks the grab offset, and updates position via `pointermove` with direct DOM style mutation (no React re-renders per frame). Portaled via `createPortal`.
- **Key files:** `RackView.tsx` (overlayRef, grabOffsetRef, overlayState, pointermove handler), `RackSlot.tsx` (RackSlotOverlay)

### Drag past empty slots blocked
- **Problem:** Empty rack slots were registered as `useDroppable` targets, causing `closestCenter` collision detection to intercept during sorting and prevent reordering past them.
- **Fix:** Replaced `DroppableEmpty` with a plain `EmptySlot` component (no droppable behavior). Empty slots are clickable for adding devices but don't interfere with sorting.
- **Key files:** `RackView.tsx` (EmptySlot component)

### Drag shadow not following drop position
- **Problem:** Without `DragOverlay`, the low-opacity "shadow" stayed at the original DOM position instead of moving to show the drop target.
- **Fix:** With `DragOverlay` removed, the sortable item itself serves as the shadow (opacity 40% when `isDragging`). The sortable transform shifts it to the drop position. The manual overlay follows the cursor.
- **Key files:** `RackSlot.tsx` (isDragging opacity)

### Rack rail U labels misaligned with devices
- **Problem:** Rail was a single stretched SVG (`preserveAspectRatio="none"`) that didn't account for CSS gap/padding between device items, causing U labels to drift out of alignment.
- **Fix:** Restructured layout so each device row is a 3-column grid (`rail | device | rail`). Rail segments are per-row SVGs sized to match the device's `uSize`. All rows sit in a flex column with uniform `gap` and `padding` via `RACK_SPACING_PX`.
- **Key files:** `RackRail.tsx` (RackRailSegment, RackRailEmpty), `RackView.tsx` (RackRow component, flex layout)

### Padding/spacing mismatch between items
- **Problem:** Percentage-based `gap` and `padding` resolved against different references (inner width vs containing block width), causing visible mismatch.
- **Fix:** Replaced percentage spacing with a fixed pixel value `RACK_SPACING_PX = 3` used for both `gap` and `padding` on the device column, and `paddingTop`/`paddingBottom` on rails.
- **Key files:** `rack-constants.ts` (RACK_SPACING_PX)

### Selection outline and drag shadow extending beyond SVG bounds
- **Problem:** `paddingBottom` (inter-item spacing) was on the same element as `outline` and `shadow`, making visual treatments extend into the gap area.
- **Fix:** Moved `paddingBottom` to an outer wrapper div; outline/shadow/transform stay on the inner sortable ref element.
- **Key files:** `RackSlot.tsx`

### Grab cursor flickering during drag
- **Problem:** Cursor reverted to `grab` when hovering other rack items during a drag operation.
- **Fix:** Set `document.body.style.cursor = 'grabbing'` on drag start (in the `activeId` useEffect), cleared on cleanup.
- **Key files:** `RackView.tsx` (useEffect for activeId)

### Black border between rack units after background change
- **Problem:** Flex `gap` on the rack container showed the dark `bg-rack-rail-bg` between rows after changing the rack background to match the content area.
- **Fix:** Removed `gap` from container. Device cells use a `bg-rack-bg` wrapper with half vertical padding (`RACK_SPACING_PX / 2` top/bottom) so adjacent cells stack to full spacing. Container has half-spacing top/bottom padding. Left/right uses full `RACK_SPACING_PX`. Container background is `bg-rack-rail-bg` so rails are continuous.
- **Key files:** `RackView.tsx` (RackRow wrapper, EmptySlot wrapper, container style)

### Empty slots must participate in sortable drag
- **Problem:** Empty rack slots were outside `SortableContext`, so dragging a device couldn't move it past empty slots or to the end of the rack.
- **Fix:** Empty slot IDs added to `sortableIds`. `EmptySlot` uses `useSortable` hook so it shifts during drag. `handleDragEnd` handles drops on `empty-*` IDs by moving the device to the end.
- **Key files:** `RackView.tsx` (EmptySlot component, sortableIds, handleDragEnd)

### Rack U size could go below occupied units
- **Problem:** User could set rack totalU below the number of U already occupied by devices.
- **Fix:** `handleUSubmit` validates `val >= usedU`. Input `min` attribute set to `usedU || 1`.
- **Key files:** `RackView.tsx` (handleUSubmit, usedU computation)

### Page crash on drag start (infinite render loop)
- **Problem:** `displaySlots` in RackView removed the dragged device from the segment list on drag start, unmounting its droppable/draggable mid-drag. This caused dnd-kit to recalculate collisions and fire `onDragOver`, which updated `targetU`, which recomputed `previewSlots`, which changed `displaySlots` again — an infinite render loop that crashed the page.
- **Fix:** Always render from `rack.slots` to keep droppables stable. Removed `displaySlots` switching logic and ghost-in-segment rendering from RackView. The dragged device is made invisible by `RackDevice` (via `isBeingDragged` check). Ghost placeholders in gap zones are handled by `DropZoneGap` (via `isOver`). Also fixed duplicate properties in store.ts interface and implementation caused by merge.
- **Key files:** `RackView.tsx` (removed displaySlots, removed previewSlots rendering), `store.ts` (deduplicated interface and implementation)

### Last device disappears when dragged
- **Problem:** Dragging a device made it `invisible` (CSS) at its origin immediately on drag start, but nothing replaced it visually until hovering over a specific drop zone. The device row just vanished, making the rack appear to shrink.
- **Fix:** Changed from `invisible` to `opacity-40` so the device stays visible as a faded ghost at its origin while being dragged, matching the original pre-rebuild behavior.
- **Key files:** `RackDevice.tsx` (isBeingDragged class)

### Dragging oversized device into gap extends rack visually
- **Problem:** Dragging a device larger than a gap (e.g., 4U into a 3U gap) caused the ghost placeholder to render at full device size, visually extending the rack past totalU. On drop, the toast correctly rejected it, but the visual overflow was confusing.
- **Fix:** Two changes: (1) `resolveTargetU` in RackDndWrapper now clamps targetU so `targetU + deviceUSize - 1 <= totalU`, preventing the preview from ever computing an overflowing layout. (2) `DropZoneGap` only shows the ghost if `draggedDevice.uSize <= uCount` (device fits in the gap).
- **Key files:** `RackDndWrapper.tsx` (resolveTargetU clamping), `DropZoneGap.tsx` (showGhost guard)

### Gap shrinks when dragging device over it
- **Problem:** When hovering over a gap, the entire gap content was replaced by just the ghost placeholder. A 3U gap with a 1U device hovering would show only the 1U ghost, losing 2U of visible space.
- **Fix:** Changed DropZoneGap to render all U rows individually. The ghost replaces only the specific U positions it occupies; remaining empty rows in the gap render normally alongside it.
- **Key files:** `DropZoneGap.tsx` (per-U rendering with ghost insertion)

### Displaced devices not compacting into vacated gaps
- **Problem:** When dragging a device to a new position, displaced neighbors were only pushed down, leaving gaps where the dragged device used to be. A 3U device moved down 1U would leave a 1U gap at the top that the displaced 1U device should fill.
- **Fix:** Added compact step to `computePreview`: after pushing overlapping devices down, displaced devices are placed at the earliest available U positions (treating the dragged device and undisplaced devices as fixed obstacles). If any displaced device can't be placed, the move is rejected. Store's `moveDevice` now delegates to `computePreview` instead of duplicating the algorithm. Removed gap size restriction from `DropZoneGap` since the preview logic handles overflow.
- **Key files:** `rack-preview.ts` (compact logic), `store.ts` (moveDevice uses computePreview), `DropZoneGap.tsx` (removed uSize <= uCount guard)

### Devices don't move out of the way during drag; can't drag into adjacent 1U gap
- **Problem:** The droppable-based approach required hovering over a specific gap zone to target it, and gaps smaller than the device were rejected. Items never visually rearranged during drag.
- **Fix:** Replaced the entire drag approach. Removed all droppables, DragOverlay, and collision detection. Instead, pointer Y delta is converted to U offset during `onDragMove`, fed to `computePreview` (with compact), and the rack renders from `previewSlots` in real-time. The device stays in the rack layout and moves within it as you drag; other items rearrange live. Removed DropZoneGap.tsx and GhostPlaceholder.tsx (no longer needed). Empty rows rendered inline in RackView.
- **Key files:** `RackDndWrapper.tsx` (delta-to-U calculation, no droppables), `RackView.tsx` (renders from previewSlots, inline empty rows), `RackDevice.tsx` (simplified, no drag opacity)

### Dragged device flickers between U positions at boundaries
- **Problem:** Device snapped between discrete U positions during drag. At the boundary between two positions the layout would re-render, shifting the element, which fed back into the delta calculation causing rapid oscillation.
- **Fix:** Separated smooth visual tracking from discrete U snapping. The dragged device follows the pointer pixel-for-pixel via `translateY(dragSmoothOffsetY)` where `dragSmoothOffsetY = pointerDelta - layoutShift`. Pointer Y is tracked directly (not via dnd-kit delta) from `pointermove` events to avoid feedback. The layout shift from U snapping is subtracted so the transform only represents the sub-U residual. Other devices still snap to U positions via previewSlots.
- **Key files:** `RackDndWrapper.tsx` (pointer tracking, layoutShiftY), `RackDevice.tsx` (translateY with dragSmoothOffsetY), `RackDndContext.tsx` (dragSmoothOffsetY field)

### Displaced devices compact too aggressively (jump to U1 instead of staying near original position)
- **Problem:** When a device was displaced by dragging, the compact logic placed it at the earliest available U in the rack (starting from U1). This caused devices to jump far from their original position even when closer spots were available.
- **Fix:** Changed compact logic to search outward from the device's original position (alternating up/down) instead of scanning from U1. Displaced devices now move the minimum distance needed to avoid overlapping the dragged device.
- **Key files:** `rack-preview.ts` (closest-fit search in compact step)

### Dragged device jumps when crossing U threshold
- **Problem:** `layoutShiftY` was calculated as `(targetU - originalStartU) * pixelsPerU`, but the actual DOM shift differed because `computePreview`'s compact logic moves other devices around, changing the layout height above the dragged device. The calculated shift didn't match the actual shift, causing a jump.
- **Fix:** Replaced the calculated `layoutShiftY` with a measured DOM shift using `useLayoutEffect`. After each render, measure the dragged element's `getBoundingClientRect().top` and compare to its initial top. The smooth offset is `pointerDelta - actualDOMShift`, which stays accurate regardless of how other devices rearrange.
- **Key files:** `RackDndWrapper.tsx` (useLayoutEffect measuring, layoutShiftRef)

### Dragged device flashes on every U threshold crossing
- **Problem:** `dragSmoothOffsetY` was computed via React state/context, but the layout shift measurement in `useLayoutEffect` ran after commit, before the offset could update. For one frame, the wrong offset was applied, causing a flash.
- **Fix:** Removed `dragSmoothOffsetY` from React state entirely. The smooth transform is now applied via direct DOM mutation (`element.style.transform`) from the pointermove handler. After React re-renders with new previewSlots (layout shift), a `requestAnimationFrame` callback re-measures the DOM and reapplies the correct offset. React handles layout; DOM mutation handles smooth tracking.
- **Key files:** `RackDndWrapper.tsx` (applySmoothTransform, pointerDeltaRef, rAF after preview), `RackDevice.tsx` (data-drag-handle attribute), `RackDndContext.tsx` (removed dragSmoothOffsetY)

### Items displaced too early during drag
- **Problem:** `Math.round` on the U delta meant items were displaced when the pointer crossed the midpoint of a U boundary. For dragging past large devices, this triggered displacement before the dragged device had visually cleared the other item.
- **Fix:** Use `Math.floor` for downward drags and `Math.ceil` for upward drags. The device must fully cross a U boundary before the targetU changes, not just pass the midpoint.
- **Key files:** `RackDndWrapper.tsx` (deltaU calculation)

### Small device displaces large device too early
- **Problem:** A 1U device dragging over a 4U device displaced it after moving just 1U of distance, regardless of the 4U device's size. Expected: displacement should happen when the dragged device passes the center of the blocking device.
- **Fix:** After computing a candidate targetU, check if it overlaps a blocking device. Only accept the move if the dragged device's leading edge has passed the blocking device's center point (in U coordinates). Works for both up and down dragging directions.
- **Key files:** `RackDndWrapper.tsx` (blocking device center-point check in updateFromPointer)

### Blocking check used stale layout and wrong threshold
- **Problem:** Three issues: (1) blocking device lookup used committed `rack.slots` instead of preview layout, so displaced devices weren't found at their current positions. (2) Bottom item couldn't be displaced because the stale lookup missed it. (3) Dragged device's vacated space wasn't treated as available for displacement.
- **Fix:** Blocking check now uses `currentLayoutRef` built from the preview layout (with dragged device removed). For downward drag, displacement triggers when the dragged device's bottom edge passes the blocker's center. For upward drag, when the top edge passes the center. Free movement into empty space uses floor/ceil as before.
- **Key files:** `RackDndWrapper.tsx` (currentLayoutRef from preview, center-point check against preview layout)

### Can't drag device into empty space; no drop target indicator
- **Problem:** (1) Any device below the current position was treated as a blocker, even with empty space between. Moving into gaps between the dragged device and a distant blocker was impossible. (2) No visual indication of where the device would land when dropped.
- **Fix:** (1) Replaced two-branch (up/down) blocker search with overlap check against the candidate position. Free movement into empty space works naturally — only devices that actually overlap the candidate position are blockers. When blocked, the position clamps to just before/after the blocker until the center threshold is crossed. (2) Added drop target indicator in RackView: a dashed accent outline rendered in the gap at the snapped target position, matching the dragged device's U size.
- **Key files:** `RackDndWrapper.tsx` (simplified blocker check with overlap), `RackView.tsx` (drop target indicator in gap rendering)

### Drop target indicator not visible
- **Problem:** `displaySlots` included the dragged device at its preview target position, so `buildRackSegments` saw it as an occupied device segment — no gap existed at the target for the indicator to render in.
- **Fix:** During drag, `displaySlots` keeps the dragged device at its original `rack.slots` position (stable DOM for smooth transform) while other devices use preview positions. This creates a gap at the target position where the dashed drop indicator renders.
- **Key files:** `RackView.tsx` (displaySlots composition, drop target in gap rendering)

### Dragged device clipped by rack container
- **Problem:** The rack container had `overflow-hidden` (paired with `rounded` for border-radius clipping), which clipped the dragged device when its `translateY` smooth transform moved it beyond the rack boundaries.
- **Fix:** Conditionally toggle `overflow-hidden` to `overflow-visible` on the rack container when a drag is active (`draggedDeviceId` is non-null). Rounded corners may bleed slightly during drag, but this is acceptable since the user's focus is on the moving element.
- **Key files:** `RackView.tsx` (rack container className conditional on draggedDeviceId)

### Displacement only triggers after full U of movement instead of at midpoint
- **Problem:** Two issues: (1) `Math.floor(rawDeltaU)` gated the candidate target, requiring a full U of pointer movement before the candidate advanced. For 1U-vs-1U devices, the center-point blocker check never ran because the candidate never reached the blocker's position. (2) `targetU` was captured in the `useEffect` closure but not in the dependency array, so the pointer handler always saw the initial value, making neighbor lookups based on current position impossible.
- **Fix:** Restructured `updateFromPointer` into three independent phases: (1) ADVANCE -- center-point displacement of the immediate neighbor in the drag direction (uses `>=`/`<=` for exact midpoint trigger), (2) RETREAT -- un-displacement when the pointer moves back past a neighbor's center (uses strict `<`/`>` to prevent oscillation), (3) FREE MOVEMENT -- `Math.floor`/`Math.ceil` for empty-space traversal, clamped to not overlap neighbors. Added `targetURef` synced alongside `setTargetU` so the pointer handler always reads the current target value.
- **Key files:** `RackDndWrapper.tsx` (targetURef, three-phase updateFromPointer)

### Displaced device overlaps dragged device at original position
- **Problem:** `displaySlots` kept the dragged device at its original position (for stable DOM transform) while using `previewSlots` for other devices. But `computePreview`'s compact logic placed displaced devices into the vacated original position. Two devices rendered at the same U, causing visual duplication and the drop target appearing in the wrong gap.
- **Fix:** Added optional `reservedUs` parameter to `computePreview` -- a set of U positions treated as occupied during compaction. RackView computes a display-specific preview with the dragged device's original positions reserved, preventing any displaced device from being compacted into that space. The store's `moveDevice` (committed layout) still uses full compaction without reserved positions.
- **Key files:** `rack-preview.ts` (reservedUs parameter), `RackView.tsx` (display-specific computePreview call with reserved positions)

### SVG rails inside rows interfere with drag and drop

- **Problem:** `RackRailSegment` SVGs were embedded in each row div. When DnD applies `transform: translateY()` to a row, the SVG rail segments move with the row, breaking visual rail continuity and creating SVG-specific pointer-event issues.
- **Fix:** Replaced SVG `RackRailSegment` with CSS `RailCell`. Changed the outer rack container from `flex flex-col` of row wrappers to a `display: grid` with three columns (`RAIL_W fr`, `SVG_W fr`, `RAIL_W fr`). Each segment renders three sibling grid cells via `React.Fragment` — left rail, content, right rail. CSS grid enforces height alignment; rail cells are `pointer-events-none` and independent of any future draggable content cell.
- **Key files:** `RackRail.tsx` (RailCell), `RackView.tsx` (grid container, React.Fragment segments)

### Drag and drop removed — rack made static
- **Problem:** Repeated bugs in drag interaction (displacement timing, display overlap, visual glitches) made the feature unstable.
- **Fix:** Removed all drag and drop code. Rack is now static (display only). Deleted: `RackDndContext.tsx`, `RackDndWrapper.tsx`, `Toast.tsx`. Simplified: `RackDevice.tsx` (no useDraggable), `RackView.tsx` (no drag state/preview/drop target), `rack-preview.ts` (only buildRackSegments remains), `rack-preview.test.ts`, `store.ts` (removed moveDevice). Uninstalled `@dnd-kit/core`.
- **Key files:** `RackView.tsx`, `RackDevice.tsx`, `rack-preview.ts`, `store.ts`

### No validation when adding a device fails
- **Problem:** Adding a device silently failed when there was no space or no contiguous gap large enough. The form just did nothing with no feedback.
- **Fix:** Added validation messages for: empty name, insufficient total space, fragmented space. Fragmented space case shows a "Compact rack to make room" button that shifts all devices toward U1 to consolidate gaps. Also validates specific U position when user clicked an empty slot.
- **Key files:** `DetailSheet.tsx` (validation logic, error display, compact prompt), `store.ts` (compactRack action)

### Drag and drop rebuilt with native pointer events

- **Problem:** Previous dnd-kit-based drag-and-drop had cascading bugs (overlay jumps, render loops, layout feedback oscillation) and was removed.
- **Fix:** Rebuilt using native pointer events. Dragged device follows pointer via direct DOM mutation (no React state per frame). Preview layout computed by pure `computePreview` function. Only `targetU` triggers React re-renders. Grid uses fixed `repeat(totalU, 1fr)` rows so rack height never changes. Rails render from fixed 1..totalU sequence.
- **Key files:** `RackDragProvider.tsx` (pointer events, drag state), `RackView.tsx` (fixed grid, preview rendering, portal overlay), `rack-preview.ts` (computePreview algorithm), `store.ts` (moveDevice action)

### Grid gap broke rail continuity and pixelsPerU calculation

- **Problem:** CSS grid `gap: RACK_SPACING_PX` added 4px between every row including rail cells, creating visible gaps between U numbers. The gap pixels also inflated `gridRect.height`, making `pixelsPerU = height / totalU` too large, which caused pointer-to-U conversion to drift progressively toward the bottom of the rack.
- **Fix:** Removed `gap` from the grid entirely. Rails are continuous without inter-row spacing. Device SVGs already have proportional internal spacing.
- **Key files:** `RackView.tsx` (removed gap from grid style)

### Drag preview null on initiation, push direction using stale slots

- **Problem:** Three related issues: (1) Initial `previewSlots` was `null` on drag start, so the rack showed no preview until the first targetU change. (2) When `computePreview` returned `null` (invalid move), the preview was set to `null`, causing the rack to snap back to committed positions. (3) Push direction was computed against `slotsRef.current` (committed slot positions) instead of preview positions, so the overlap-zone check used stale device positions after displacement.
- **Fix:** (1) Set initial `previewSlots` to current slots on drag start. (2) Only update targetU and preview when `computePreview` returns a valid result; keep last valid preview on rejection. (3) Added `previewSlotsRef` to track current preview slots, used by `computeTargetU` for the overlap-zone push direction check.
- **Key files:** `RackDragProvider.tsx` (previewSlotsRef, initial preview, null guard)

### Devices snap instantly to preview positions during drag

- **Problem:** During drag-and-drop, displaced devices jumped to their new positions immediately with no visual transition, making it hard to track which devices moved where.
- **Fix:** Devices always render at their real `gridRow` (from committed slots). During drag, a `translateY` offset computed from `(previewStartU - realStartU) * pixelsPerU` slides them to their preview position with a 200ms ease-out CSS transition. `pixelsPerU` is measured from the grid element on drag initiation and exposed via DragContext.
- **Key files:** `RackDragProvider.tsx` (pixelsPerU in context), `RackView.tsx` (translateY offset, transition)

### JSON export click did not always trigger a download

- **Problem:** `handleExport` revoked the object URL and removed the anchor element synchronously after `a.click()`. In WebKit-based browsers the navigation/download can be cancelled if the URL is revoked before the browser starts streaming the blob.
- **Fix:** Defer `removeChild` and `URL.revokeObjectURL` to a `setTimeout(..., 0)` callback so cleanup runs after the click is processed. Also set `display: none` and `rel="noopener"` on the temporary anchor for hygiene.
- **Key files:** `Settings/SettingsView.tsx` (handleExport)

### Boot on a fresh origin overwrites server data with seed

- **Problem:** When the dev server fell back to a new port (e.g., 5174 because 5173 was already in use), the browser treated it as a new origin with empty localStorage. `loadData()` then fell back to `initial-data.json` and immediately called `saveData()`, which POSTed the seed to `/api/data` and overwrote the populated `data/rack-data.json` on disk. The async server fetch happened later and never recovered the data because the file had already been clobbered.
- **Fix:** Three-part change:
  1. Split the persistence helper into `saveLocal` (localStorage only) and `saveData` (localStorage + POST). `loadData()` now uses `saveLocal` for the migration cache and never POSTs the in-memory seed when localStorage is empty. The async `loadFromServer()` runs as before and replaces in-memory state if the server has data.
  2. `importData` and `resetData` pass `{ force: true }` to `saveData`, which sends `X-Force-Overwrite: true` so the server-side guard does not block legitimate destructive user actions.
  3. The Vite `/api/data` POST handler now diffs incoming payload entity counts (devices+games+components) against the existing file. If the write would drop 3+ entries, it returns 409 unless the request includes `X-Force-Overwrite: true`. This is defense-in-depth against any future client-side bug that tries to clobber the save file.
- **Key files:** `store/store.ts` (loadData, saveLocal, saveData with opts, importData, resetData), `vite.config.ts` (validateDataPayload returns parsed data, detectDataLoss helper, POST handler force-header check)

### Shelf shows bordered wrapper when device.type is not 'shelf'
- **Problem:** `RackDevice` decided wrapper chrome (rounded-sm + inset border shadow) via `device.type === 'shelf'`, but the SVG template is picked by `matchTemplate(productName)`. Existing shelf devices in stored data have `type: "utility"` with `productName: "Shelf"`, so the SVG rendered as a shelf but the wrapper kept drawing a bordered panel — visible as a rounded outline on top/left/right.
- **Fix:** `isShelf` now ORs `device.type === 'shelf'` with `matchTemplate(device.productName) === 'shelf'`, aligning wrapper detection with SVG detection. Any device that renders as a shelf SVG gets the unframed wrapper.
- **Key files:** `Rack/RackDevice.tsx` (isShelf), `SVG/matcher.ts` (matchTemplate)

### Rack drag rebuilt on a specified layout rule

- **Problem:** The layout during a drag depended on pointer history. `computePreview` pushed neighbours in one direction only, chosen by which half of a neighbour the pointer was over in the previous preview. The same target U could give two layouts, and in a full rack many valid reorders were rejected. Four earlier rewrites changed pointer handling without specifying where neighbours go.
- **Fix:** `moveTo` in `rack-layout.ts` is a pure function of the committed layout, the dragged device and the target U. A neighbour moves only when the dragged device passes it, into the space the dragged device left, and only as far as it must; nothing is pushed into free space. `nearestMove` snaps to the nearest valid target, so a swap happens at the neighbour's midpoint. `rack-layout.test.ts` checks every layout of racks up to 6U (6,875 moves) against a brute-force search. Do not add direction or pointer-history inputs to this function. Supersedes the floor/ceil thresholds in "Items displaced too early during drag".
- **Key files:** `lib/rack-layout.ts`, `lib/rack-layout.test.ts`, `Rack/useRackDrag.ts`, `Rack/RackView.tsx`

### Drop was discarded when the pointer was released outside the rack

- **Problem:** `RackDragProvider` committed a drop only if the pointer was inside the rack rectangle at release, although the preview showed the move as done.
- **Fix:** `useRackDrag` commits whatever the preview shows. The device element captures the pointer, so release anywhere ends the drag.
- **Key files:** `Rack/useRackDrag.ts`

### Touch drag scrolled the page; cancelled touch left the drag stuck

- **Problem:** Rack devices had no `touch-action` and no `pointercancel` handler, and listeners were attached to `document`.
- **Fix:** Devices have `touch-action: none` (`touch-none`), use pointer capture, and discard the preview on `pointercancel` and Escape. Arrow keys move a focused device to the next valid position.
- **Key files:** `Rack/useRackDrag.ts`, `Rack/RackView.tsx`

### Drag drifted because the rack border was counted in pixels-per-U

- **Problem:** Pixels-per-U was `getBoundingClientRect().height / totalU`, which includes the grid's 2px top and bottom borders.
- **Fix:** `useRackDrag` uses `clientHeight` and `clientTop`, which exclude the border, measured on every pointer event.
- **Key files:** `Rack/useRackDrag.ts`

### Devices could end up outside the rack or overlapping

- **Problem:** `setTotalU` compared the new size with the sum of device sizes, so a rack with gaps could be shrunk past its lowest device. Editing a device's U size had no fit check. A slot pointing at a deleted device crashed `computePreview`.
- **Fix:** Position moved onto the device (`Device.startU`, schema version 2), so a slot cannot outlive its device. `setTotalU` rejects a size below the lowest occupied U, `updateDevice` and `addDevice` reject a size or position that does not fit, the device form shows a message, and `normalizeLayout` repairs stored data on every load.
- **Key files:** `store/store.ts`, `store/migrate.ts`, `lib/rack-layout.ts`, `Detail/DetailSheet.tsx`, `types/index.ts`

### Wrong SVG chosen by product-name pattern

- **Problem:** The drawing was chosen on every render by ordered regular expressions on `productName` (`/apc|ups|battery/` matches any name containing "ups"), and the user could not override it.
- **Fix:** `Device.templateId` stores the choice. The patterns only suggest a default in the device form and migrate old data. The form has a Front Panel picker.
- **Key files:** `SVG/generator.tsx`, `SVG/templates/index.ts`, `SVG/matcher.ts`, `Detail/DetailSheet.tsx`

### Dev and production served `/api` from two separate implementations

- **Problem:** `vite.config.ts` and `server/index.mjs` each implemented `/api/data` and the Steam routes, and had to be changed together.
- **Fix:** `server/index.mjs` exports `createApiHandler`; `vite.config.ts` mounts it. Change API behaviour in `server/` only.
- **Key files:** `server/index.mjs`, `vite.config.ts`

### No cover art for newer Steam games (for example CONTROL Resonant)

- **Problem:** The cover URL was built from the app id alone (`steamcdn-a.akamaihd.net/steam/apps/<id>/library_600x900_2x.jpg`). Newer Steam apps keep their images under a per-app hash, so that URL returns 404. Present before the refactor; the old Vite plugin built the same URL.
- **Fix:** `fetchSteamCovers` in `server/index.mjs` asks Steam's `IStoreBrowseService/GetItems` for the real asset path (`asset_url_format` plus `library_capsule_2x`). An app missing from the answer keeps the old URL, which still works for older games. Used by `/api/steam-search` and `/api/steam-library`.
- **Key files:** `server/index.mjs` (fetchSteamCovers), `server/index.test.mjs`

### Game panel showed a cropped banner after saving

- **Problem:** The edit form previewed the cover at 2:3, but the read-only view drew the same image at `aspect-[2/1] object-cover`, cutting the box art to a strip.
- **Fix:** The read-only view uses `aspect-[2/3]`, the same as the preview.
- **Key files:** `Games/GameDetailSheet.tsx`

### Game panel buttons scrolled out of reach

- **Problem:** Add/Save/Cancel and Delete/Edit sat at the end of the scrolling content, below the requirements, and the edit-mode requirements had their own `max-h-40` scroll area inside the panel's scroll area.
- **Fix:** The requirements have no height cap and scroll with the panel. The buttons are in a footer outside the `ScrollArea`, so they stay at the bottom of the panel.
- **Key files:** `Games/GameDetailSheet.tsx`

### Dropdowns had no caret

- **Problem:** `selectCls` in `DetailSheet.tsx` and `ComponentDetailSheet.tsx` set the caret with a Tailwind arbitrary value, `bg-[url("data:image/svg+xml,...")]`, whose data URL contains spaces. A class name cannot contain a space, so Tailwind never generated the rule; with `appearance-none` also set, every select rendered as a plain box.
- **Fix:** One `select` rule in `src/index.css` (`@layer base`) sets `appearance: none` and the caret background. `selectCls` is now `inputCls` plus `pr-8`.
- **Key files:** `src/index.css`, `Detail/DetailSheet.tsx`, `Components/ComponentDetailSheet.tsx`

### Rail holes and U numbers did not scale with the rack

- **Problem:** `RailCell` drew each mounting hole at a fixed 4px and each U number at a fixed 8px. The rack changes width between the fit size and the zoomed size, so the holes and numbers kept their pixel size while everything around them scaled, and looked like a different shape at each zoom.
- **Fix:** The rail's inner element is a size container (`containerType: 'inline-size'`); the hole is `18cqw` square and the number is `35cqw`, both fractions of the rail's width.
- **Key files:** `Rack/RackRail.tsx`

### Clicked rack device kept a blue ring

- **Problem:** `useRackDrag` focuses a device on pointer down so the arrow keys work. Browsers can treat that scripted focus as `:focus-visible`, so the wrapper's `focus-visible:outline-accent` drew a blue ring on a device selected by click.
- **Fix:** Pointer down sets `data-pointer` on the wrapper; blur removes it. The focus ring applies only to `:focus-visible:not([data-pointer])`, so keyboard focus still shows it.
- **Key files:** `Rack/useRackDrag.ts`, `Rack/RackView.tsx`

### Clicked rack device still showed the browser's own focus ring
- **Problem:** After a key press (for example Escape to close the panel), the next click on a device drew a blue ring. The earlier fix removed only the app's accent outline for a pointer focus. The browser's default `:focus-visible` outline still applied, because a scripted `focus()` after keyboard use matches `:focus-visible`.
- **Fix:** A device with the `data-pointer` mark gets `outline-hidden`, which overrides the browser's default outline as well.
- **Key files:** `src/components/Rack/RackView.tsx`

### Shadow on the right edge of the screen with every panel closed
- **Problem:** A closed detail panel sat exactly one panel width off screen. Its left shadow (24px blur) and left border still reached into the window.
- **Fix:** A closed panel moves 32px further (`md:translate-x-[calc(100%+32px)]`), so the shadow is off screen too.
- **Key files:** `src/components/Detail/DetailSheet.tsx`, `src/components/Components/ComponentDetailSheet.tsx`, `src/components/Games/GameDetailSheet.tsx`

### Duplicate entries in the Front Panel dropdown
- **Problem:** A generated drawing that no device used stayed in the data forever and appeared in the dropdown beside the drawing in use. The store removed a drawing only when a device stopped using it, so one that became unused another way (a direct edit of the data file, a full save from stale browser state) was never removed.
- **Fix:** One generated drawing may exist for each product and U size (`templateKey`). `migrateData`, which runs on every load, drops every drawing that no device refers to, then keeps the most recent of two drawings of one product and moves every device to it. `saveTemplate` applies the same rule when a new drawing is saved.
- **Key files:** `src/store/migrate.ts`, `src/store/store.ts`, `src/components/Detail/DetailSheet.tsx`

### Rack jumped instead of animating between the Devices view and the rack view
- **Problem:** Going from the Devices view back to the rack view, the rack took its new size and place at once while the devices and rails still animated, so the motion juddered. The view change renders the rack twice, one frame apart. The second render ran while the size animation was one frame old and recorded the rack's animated position as its resting position. The next view change then animated from that wrong position, which was almost the target, so no animation was visible.
- **Fix:** The measurement removes the running animation's own transform, so a render during an animation records the resting position. The rack also no longer shifts or narrows for the labels.
- **Key files:** `src/components/Rack/RackView.tsx`

### An open tab wrote its old copy over changes made to the data file

- **Problem:** The app read `/api/data` once, at load. A tab left open kept its own copy of the whole document and POSTed that copy on its next edit. A part removed from `data/rack-data.json` outside the tab (by another tab or by editing the file) came back as soon as the open tab saved anything.
- **Fix:** `App.tsx` calls `syncFromServer()` each time the window regains focus, so the tab holds the server's copy before the user can edit.
- **Key files:** `components/App.tsx` (focus effect), `store/store.ts` (`syncFromServer`)

### A drawing generation outlived its form
- **Problem:** Closing the device panel, or selecting another device, while "Generate with Claude" ran left the request and the server's Claude run going. When it finished, its drawing was set on whichever device form was open by then.
- **Fix:** An effect in the device panel aborts the request when the selected device or the create mode changes. The server already stops the Claude run when the request drops.
- **Key files:** `src/components/Detail/DetailSheet.tsx`

### Views redrew on every store change, and drawings on every pointer move
- **Problem:** `Sidebar`, `SystemTab`, `GamesView`, `GameDetailSheet` and `ComponentDetailSheet` called `useStore()` with no selector, so each redrew on any store change. Dragging a device between the rack and the Equipment drawer redrew every stored device's drawing and both rails on each pointer move, and measured the rack each time. Each save serialised the whole document twice, and a window focus replaced every object even when the server data was the same.
- **Fix:** Selectors everywhere. `DeviceSVG` and `GameCard` are memoised, the rails are built once per rack size, and the rack skips its measuring while only the ghost moves. `saveData` serialises once. `syncFromServer` keeps the current objects when the data is unchanged.
- **Key files:** `src/components/SVG/generator.tsx`, `src/components/Rack/RackView.tsx`, `src/store/persistence.ts`, `src/store/store.ts`

### Steam requests could hang and one request body had no size limit
- **Problem:** The server waited on Steam with no timeout, so a request Steam never answered stayed open. `POST /api/steam-backfill` read a body of any size, and a body that was not a list threw.
- **Fix:** Every Steam request times out after 15 seconds. The backfill body is limited to 1 MB and must be a list.
- **Key files:** `server/index.mjs`

### The Docker image stopped building after the API moved to server/
- **Problem:** The builder stage copied only `rack-manager/` into `/build`. `vite.config.ts` imports `../server/index.mjs`, which was not in the builder, so `npm run build` failed with `Could not resolve '../server/index.mjs'` and the `docker-publish` workflow published no image.
- **Fix:** The builder works in `/build/rack-manager` and copies `server/index.mjs` and `server/generate-svg.mjs` to `/build/server`, the same layout as the repo. The runtime stage copies from the new paths.
- **Key files:** `Dockerfile`
