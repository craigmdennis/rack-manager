# Rack Drag and Drop — Design Spec

**Date:** 2026-04-02

## Overview

Add HTML5 native drag and drop to the rack. Devices are draggable; gaps rearrange themselves around device moves. No new dependencies.

## Behaviour

- Only devices are drag sources. Gaps cannot be initiated as drags.
- Gaps are not drop targets. The rack container is the single drop target.
- As a device is dragged, other devices and gaps rearrange in real time.
- Dragging past gaps works naturally — the gap absorbs or expands around the moved device.
- Clicking a gap still opens the add-device dialog (unchanged).
- If all rack U positions are occupied by devices (no gaps), a drop that would cause overflow is rejected and the rack returns to its original layout.

## State

Two pieces of local state in `RackView`:

```ts
draggedDeviceId: string | null  // device currently being dragged
hoverU: number | null           // U position currently under the pointer
```

When both are set, `RackView` renders from a computed preview. On drop it commits; on `dragend` (fires even on cancelled drags) it clears both.

## Preview Algorithm (`computeDragPreview`)

Lives in `rack-preview.ts`. Called on every `dragenter` during a drag.

```
computeDragPreview(slots, devices, draggedId, targetU, totalU) → RackSlot[]
```

1. Remove the dragged device from slots.
2. Insert it at `targetU`.
3. Sort all slots by `startU`.
4. **Forward pass (push-down):** walk through sorted slots; if a device overlaps the previous one, push it to `prev.startU + prev.uSize`.
5. **Overflow check:** if the last device's end exceeds `totalU` and there are gaps available (total occupied U ≤ `totalU`):
   - **Backward pass (pull-up):** clamp the last device to `totalU - lastDevice.uSize + 1`, then walk backward — for each pair, if the upper device overlaps the lower, move it to `lower.startU - upper.uSize`.
   - If after the backward pass `device[0].startU < 1`, the rack is genuinely full — return original slots unchanged.
6. Return the resolved slots.

### Example

totalU=8, Device A (3U) @ U1, Device B (3U) @ U4. Drag A to U7:
- Remove A. Insert A@U7. Sort → [B@U4, A@U7].
- Forward pass: B@U4 (ok), A@U7 → end=U9, overflow.
- Backward pass: clamp A → U6. B ends@U6, overlaps A → push B to U3.
- Result: B@U3, A@U6. ✓

## Event Handling

| Target | Event | Action |
|---|---|---|
| Device row | `dragstart` | Set `draggedDeviceId`; suppress browser ghost via `setDragImage` on a 1×1 transparent element |
| Device row | `dragenter` | Set `hoverU` to `slot.startU` |
| Gap cell (each 1U button) | `dragenter` | Set `hoverU` to that cell's U |
| Rack container | `dragover` | `e.preventDefault()` — enables drop |
| Rack container | `drop` | Call `moveDevice(draggedDeviceId, hoverU)`; clear state |
| Rack container | `dragend` | Clear `draggedDeviceId` and `hoverU` |

`dragend` fires on the drag source regardless of whether a drop occurred, making it a reliable cleanup point.

## Visual Feedback

- Dragged device: renders at its live preview position with `opacity-40`.
- No additional drop indicator — the real-time rearrangement is the feedback.
- Device rows get `cursor-grab` at rest.
- Browser controls the drag cursor via `dataTransfer.effectAllowed = 'move'`.
- No smooth animation — items snap to U positions on each `dragenter`.

## Store Change

Add one action to `store.ts`:

```ts
moveDevice(id: string, targetU: number): void
```

Internally calls `computeDragPreview` with the current `rack.slots`, `devices`, `id`, `targetU`, and `rack.totalU`. Sets `rack.slots` to the full resolved result (which may reposition multiple devices, not just the dragged one) and persists. If `computeDragPreview` returns the original slots unchanged (rack full, invalid drop), the store state is unchanged.

## Files Changed

| File | Change |
|---|---|
| `rack-manager/src/lib/rack-preview.ts` | Add `computeDragPreview` function |
| `rack-manager/src/components/Rack/RackView.tsx` | Drag state, event handlers, render from preview during drag, `cursor-grab` on device rows |
| `rack-manager/src/store/store.ts` | Add `moveDevice` action |

## Out of Scope

- Smooth sub-U animation (translateY tracking)
- Keyboard drag support
- Touch drag support
- Dragging gaps directly
- Multi-device selection drag
