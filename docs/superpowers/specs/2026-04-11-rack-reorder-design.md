# Rack Device Reordering -- Design Spec

## Overview

Add drag-and-drop reordering of devices within the rack. Devices snap to exact U positions. Overlapping devices are pushed aside with cascading displacement. Gaps merge and split automatically. The rack never visually grows or shrinks during a drag.

## Prior Art & Lessons Learned

The rack previously had drag-and-drop (using `@dnd-kit`) which was removed due to cascading bugs. See `BUGS.md` for the full history. This redesign must avoid the same failure modes. Key lessons:

1. **Overlay must track the grab point exactly.** The previous `DragOverlay` used stale `rect.current.initial`, causing jumps. Solution: measure `getBoundingClientRect()` at drag start, track grab offset, update via direct DOM mutation from `pointermove` -- never via React state.

2. **No feedback loops between pointer tracking and layout.** Previously, layout shifts from U-snapping fed back into the delta calculation, causing oscillation. Solution: the dragged device's visual position is entirely DOM-driven (pointer-relative), decoupled from the React layout of other devices.

3. **Rack height must be constant.** Previous implementations allowed the rack to visually grow when a ghost placeholder was larger than the gap it occupied. Solution: the placement algorithm guarantees total U space is conserved -- devices + gaps always equal `totalU`. The grid template is fixed.

4. **U numbers must never duplicate or disappear.** Rails render from a fixed `1..totalU` sequence, independent of device positions.

5. **Keep droppable/draggable lifecycle stable.** Previous crashes came from mounting/unmounting draggable elements mid-drag. Solution: avoid dnd-kit's sortable abstraction entirely. Use a single drag source (the device) and compute target position from pointer coordinates against the rack's DOM geometry.

## Interaction Model

### Starting a drag
- Click and hold anywhere on a device row (SVG panel or rail area)
- Distance activation threshold: ~5px of movement before drag initiates
- Below threshold: treated as a click (selects device, opens detail sheet)
- On drag start: record the grab point offset from the device's top-left corner

### During drag
- **Dragged device follows the pointer exactly** at the grab point -- no snapping the device itself to a different coordinate. The device sticks to the mouse using direct DOM `style.transform` from `pointermove`, not React state.
- **Ghost preview** of the rack layout shows where all other devices would end up if dropped at the current target U. This preview updates as the pointer moves. The preview is rendered via React (re-rendering other devices at their preview positions).
- **Target U** is computed from the pointer's Y position relative to the rack container, snapped to U boundaries. This determines placement, not the device's visual position.
- **The rack container height never changes.** The CSS grid row template is fixed at `totalU` rows. Devices and gaps fill these rows but never add or remove rows.

### Overlap & push direction
When the computed target U would cause the dragged device to overlap an existing device:
- **Top-half overlap** (pointer is in the upper half of the blocking device): the blocking device is pushed **down**
- **Bottom-half overlap** (pointer is in the lower half of the blocking device): the blocking device is pushed **up**
- **Cascade**: pushed devices may push others in the same direction, consuming available gap space
- **Reject**: if the cascade would push any device past U1 (top) or totalU (bottom), the target U does not advance -- the preview stays at the last valid position

### Dropping
- On drop: commit the preview layout to the store (`moveDevice(deviceId, targetStartU)`)
- The dragged device transitions from pointer-following to its final grid position

### Cancelling
- Escape key or dropping outside the rack: device returns to its original position
- All preview state is discarded

## Placement Algorithm

Pure function: `computePreview(slots, devices, totalU, movedDeviceId, targetStartU) -> RackSlot[] | null`

Returns `null` if the move is invalid (overflow).

### Steps

1. **Remove the moved device** from the slot list
2. **Place the moved device** at `targetStartU`
3. **Find overlapping devices** -- any device whose U range intersects the moved device's new range
4. **Determine push direction** from the pointer's Y position relative to the blocker's vertical center: pointer above center -> push blocker down, pointer below center -> push blocker up
5. **Push overlapping devices** in the determined direction:
   - Move each overlapping device just enough to clear the moved device
   - If the pushed device now overlaps another device, recursively push that one too
   - If any device would be pushed below U1 or above totalU, return `null` (invalid)
6. **Merge adjacent gaps** -- this happens implicitly since gaps are computed by `buildRackSegments()`, not stored

### Constraints
- Every device must fit within `1..totalU`
- No two devices may overlap in U-space
- Total occupied U + total gap U must always equal `totalU`

## Architecture

### Store changes (`store.ts`)
- **`moveDevice(deviceId: string, targetStartU: number)`**: validates via `computePreview`, updates `rack.slots`, persists
- Remove: `compactRack` stays as-is (still useful from the UI)

### New pure functions (`rack-preview.ts`)
- **`computePreview(slots, devices, totalU, movedDeviceId, targetStartU): RackSlot[] | null`**: placement algorithm as described above
- Existing `buildRackSegments()` unchanged

### Drag infrastructure
- **No dnd-kit.** Use native pointer events (`pointerdown`, `pointermove`, `pointerup`) directly. This avoids the lifecycle/measurement issues that plagued the dnd-kit implementation.
- Drag state lives in a ref-based system (not React state) to avoid re-render-per-frame:
  - `isDragging: boolean`
  - `draggedDeviceId: string`
  - `grabOffset: { x, y }` -- offset from device top-left to pointer at drag start
  - `pointerY: number` -- current pointer Y
  - `originalStartU: number` -- device's starting U before drag
  - `targetU: number` -- computed snap target (React state, triggers preview re-render)
- The dragged device's visual transform is applied via direct DOM mutation from `pointermove`
- `targetU` changes trigger React re-renders to update the preview layout of other devices

### RackView changes
- Wrap device rendering in a drag handler component
- During drag: render other devices at their `computePreview` positions, render the dragged device at its original grid position but with `pointer-events: none` and reduced opacity (ghost), and render the actual dragged device via a portal with pointer-following transform
- Rail U numbers always render from a fixed `1..totalU` sequence -- never derived from device positions
- Remove click-on-gap-to-create-device interaction (creation UX addressed separately)
- Rack container: CSS grid with fixed row template based on `totalU`

### Preventing previous bugs (explicit guards)

| Bug | Guard |
|-----|-------|
| Overlay jumps on drag start | Measure `getBoundingClientRect()` at `pointerdown`, not from cached rect |
| Flickering between U positions | Dragged device follows pointer via DOM mutation; U-snap only affects other devices |
| Rack grows/shrinks during drag | Grid template is `repeat(totalU, 1fr)` -- fixed. Preview algorithm conserves total U. |
| U labels misaligned | Rails render independently per fixed U sequence, not per device |
| Infinite render loop | Pointer tracking is ref-based, only `targetU` is React state. No state -> layout -> state cycle. |
| Displaced device overlaps original position | Preview removes dragged device from layout before computing positions |
| Device clipped by container | `overflow: visible` on rack container during drag |

## Data Model

No changes. `Rack.slots` remains `RackSlot[]` with `{ startU, deviceId }`. Gaps remain implicit (computed by `buildRackSegments`).

## Out of Scope

- Draggable gaps (gaps move as consequence of device movement only)
- Auto-scroll during drag (future enhancement)
- Device creation UX (separate spec)
- Touch/mobile drag support (future enhancement)
- Keyboard-accessible reordering (future enhancement)

## Testing

### Unit tests (`rack-preview.test.ts`)
- `computePreview`: place in empty gap, place with push down, place with push up, cascade push, overflow rejection, no-op (same position), gap merging after move, gap splitting

### Manual test scenarios
- Drag 1U device past 4U device -- displacement triggers at center point
- Drag 4U device into 2U gap between two devices -- push cascade
- Drag device to U1 (top of rack) and totalU (bottom) -- boundary handling
- Drag and cancel (Escape) -- returns to original
- Drag and release outside rack -- returns to original
- Verify U rail numbers stay stable throughout all drags
- Verify rack container height never changes during drag
