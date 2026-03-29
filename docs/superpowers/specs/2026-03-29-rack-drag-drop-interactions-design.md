# Rack Drag & Drop Interactions — Design Spec

## Summary

Replace the current dnd-kit sortable list approach with a U-position-based drag and drop system. Devices mount at specific rack unit positions with gaps allowed between them. Dragging provides live preview of the final layout before committing. The visual design of the rack stays identical — only the interaction plumbing changes.

## Design Decisions

| Decision | Choice | Rationale |
|----------|--------|-----------|
| Positioning model | Hybrid — fixed U positions, gaps allowed | Realism of physical rack mounting with convenience of drag reorder |
| Drag behavior | Smart reorder (gap-aware) | Drop between devices to reorder; drop onto empty gap to place precisely |
| Overflow handling | Push neighbors down | Devices below shift to make room; reject if push exceeds totalU |
| Drag feedback | Ghost placeholder + live preview | Dashed outline at target, neighbors animate to preview final positions |
| Empty U display | Subtle grid lines | Faint lines at U boundaries on rails, no buttons or labels |
| Empty U interaction | Click opens detail sheet in create mode | Pre-fills startU with the clicked U position |
| External drag-in | No — rack-only | Devices created via detail sheet, drag is only for rearranging |
| Origin during drag | Empty gap | Original position immediately becomes empty space |
| Rejection feedback | Animate back + toast | Device snaps to original position, toast explains "not enough room" |

## Data Model

### Unchanged structures

```typescript
interface RackSlot { startU: number; deviceId: string }
interface Rack { totalU: number; slots: RackSlot[] }
interface Device { id: string; name: string; productName: string; type: DeviceType; uSize: number; system: SystemInfo | null }
```

### What changes

- `startU` becomes the source of truth — no longer recalculated by packing devices contiguously
- Gaps between devices are implicit: if device A ends at U3 and device B starts at U6, then U4-5 are empty
- `slots` array stays sorted by `startU` ascending

### New store action

Replace `reorderSlots(slots)` with:

- **`moveDevice(deviceId, targetU)`** — moves a device to a specific U position, shifting neighbors down if needed. Used for all drop scenarios (gap drops, between-device drops, below-all drops). The drop zone determines the `targetU`; the store action is always the same.

Validates that the move would not push any device past `totalU`. If invalid, the action is rejected (no state change).

### Existing actions unchanged

- `addDevice(device, startU)` — still used for new device creation
- `removeDevice(id)` — still used for deletion

## Drag Lifecycle

### 1. Idle State

- Devices render at their `startU` positions with `cursor: grab`
- Empty Us show faint horizontal grid lines at U boundaries
- Rails show U numbers and mounting holes continuously through both occupied and empty space
- Clicking empty space opens detail sheet in create mode with `startU` pre-filled

### 2. Drag Start

Triggered by: 8px mouse movement or 300ms touch hold.

- The dragged device's original position immediately becomes empty space (grid lines)
- The device appears as a floating DragOverlay following the cursor
- `cursor: grabbing` set on `document.body`
- Haptic feedback on touch (20ms vibrate)

### 3. Hover Over Drop Zone

As the cursor moves, the system identifies the nearest drop zone and computes a preview state.

- A ghost placeholder (dashed accent border, translucent accent fill) appears at the target position showing the device name and U size
- Other devices animate to their preview positions via CSS transitions
- The preview shows the exact final layout that will result from dropping here
- If the drop would overflow the rack, no ghost is shown (zone treated as invalid)

### 4. Drop (valid)

- Preview state commits as the real state
- Ghost placeholder becomes the actual device (accent glow, fades to normal)
- DragOverlay removed
- Store persists new positions to localStorage and server
- `cursor: grabbing` cleared from body

### 5. Drop (invalid — overflow)

- Device animates back to its original position
- Toast notification: "Not enough room -- device would exceed rack capacity"
- All preview state reverts (neighbors animate back)

### 6. Cancel (Escape key or drag interruption)

- Device animates back to original position
- All preview state reverts
- No toast needed

## Drop Zone Architecture

Three types of droppable regions, all using `useDroppable` from `@dnd-kit/core`:

### Between-device zones

- Thin invisible droppable areas between each pair of adjacent devices, and above the first device
- When hovered, expand to show the ghost placeholder at correct U size
- Trigger neighbor shifting in the preview state
- Handle the "reorder" use case

### Empty gap zones

- Each contiguous run of empty Us is a single droppable
- Example: U4-U6 empty = one zone, not three
- When hovered, ghost snaps to the top of the gap
- If device fits within gap: no shifting needed
- If device is larger than gap: neighbors below shift down (push behavior)

### Below-all zone

- Covers everything from the last device to the bottom of the rack
- Dropping here places the device at the next U after the last device

### Drop zone resolution

```
On hover over any zone:
  1. Determine which zone the cursor is in
  2. Calculate targetU for the dragged device
  3. Compute preview layout:
     - Fits without shifting? -> place it, mark valid
     - Needs to shift neighbors? -> shift down, check if last device <= totalU
     - Would overflow? -> mark invalid (no ghost, no preview)
  4. Render rack from preview state with CSS transitions
```

## Preview State Engine

The core logic that drives the live preview. Implemented as a pure function, independently testable.

**Input:** current `slots[]`, dragged `deviceId`, target `startU`

**Output:** preview `slots[]` (with new positions for all affected devices) + `valid` boolean

**Algorithm:**

1. Remove the dragged device from the slot list
2. Insert it at `targetU`
3. Walk the list top to bottom:
   - If this device overlaps the previous device's range, push it down to `previousEndU + 1`
   - Cascade: if pushing this device causes it to overlap the next, continue pushing
4. Check if the last device's end position exceeds `totalU`
   - Yes: return `{ slots: currentSlots, valid: false }` (no change)
   - No: return `{ slots: previewSlots, valid: true }`

## Component Structure

### Keep unchanged

- **`RackRail.tsx`** — rail segments with U numbers and mounting holes
- **`rack-constants.ts`** — all sizing math (CELL_H, U_H, U_GAP, contentHeight, RACK_SPACING_PX)
- **Device SVG templates** — all files in `SVG/templates/`
- **`DetailSheet.tsx`** — device editing and creation UI

### Refactor

- **`RackView.tsx`** — strip down to rendering only. Iterates U positions, places devices and empty regions. Consumes preview state during drag. No drag orchestration logic.
- **`RackDndProvider.tsx`** (new) — wraps `DndContext` from `@dnd-kit/core`. Configures sensors. Manages `DragOverlay`. Handles `onDragStart`, `onDragOver`, `onDragEnd`. Computes and exposes preview state via React context.
- **`RackDevice.tsx`** (new, replaces `RackSlot.tsx`) — a draggable device row using `useDraggable`. Renders device SVG in a RackRow with rails. No sortable logic.
- **`DropZoneBetween.tsx`** (new) — invisible between-device droppable. Expands to ghost placeholder on hover.
- **`DropZoneGap.tsx`** (new) — empty gap droppable. Shows grid lines normally, ghost on hover.
- **`DropZoneBelow.tsx`** (new) — bottom-of-rack droppable.

### New

- **`useRackPreview.ts`** (new) — hook wrapping the pure preview calculation function. Takes current slots, dragged device, and target U. Returns preview slots and validity.
- **`Toast.tsx`** (new) — simple toast component for rejection feedback.

### Remove

- **`@dnd-kit/sortable`** — entire package dependency
- **`RackSlot.tsx`** — replaced by `RackDevice.tsx`
- All manual overlay code in current `RackView.tsx` (pointerMove handlers, overlayRef, grabOffsetRef)
- Custom `rackCollisionDetection` function
- Auto-scroll RAF loop (replaced by dnd-kit's built-in `autoScroll`)

## Visual Behavior Summary

| State | Device at origin | Drop target | Other devices | Cursor | Overlay |
|-------|-----------------|-------------|---------------|--------|---------|
| Idle | Normal render | N/A | Normal | `grab` | None |
| Dragging (no hover) | Empty gap (grid lines) | N/A | Normal | `grabbing` | Device follows cursor |
| Dragging (hover valid) | Empty gap | Ghost (dashed accent border) | Animate to preview positions | `grabbing` | Device follows cursor |
| Dragging (hover invalid) | Empty gap | No ghost | Normal | `grabbing` | Device follows cursor |
| Drop (valid) | N/A | Device placed (accent glow) | At new positions | `grab` | Removed |
| Drop (invalid) | Device returns | N/A | Animate back | `grab` | Animate back |
| Cancel | Device returns | N/A | Animate back | `grab` | Removed |

## Keyboard Accessibility

The current system uses dnd-kit's KeyboardSensor with arrow keys to reorder in the sortable list. The new system keeps KeyboardSensor but navigation changes:

- Tab focuses draggable devices
- Space/Enter picks up a device
- Arrow keys cycle through droppable zones (between-device, gap, below-all)
- Space/Enter drops at the focused zone
- Escape cancels

This is built into dnd-kit's core — `useDraggable` and `useDroppable` handle keyboard focus and activation automatically. No custom keyboard logic needed.

## What This Does NOT Change

- The visual appearance of the rack (device SVGs, rails, spacing, colors, dark theme)
- How device selection works (click to select, accent border + glow)
- The detail sheet (creation, editing, deletion)
- The game assignment system
- The header (rack size editor, add device button)
- Mobile/touch support (same sensor config)
- Data persistence (localStorage + server sync)
