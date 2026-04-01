# Rack Drag-and-Drop Reorder Design

**Date:** 2026-04-02

## Overview

Add drag-and-drop reordering to the rack device list using `@hello-pangea/dnd` with all library defaults in place.

## Library

**`@hello-pangea/dnd`** — maintained fork of react-beautiful-dnd. Designed specifically for vertical list reordering. Minimal API: `DragDropContext`, `Droppable`, `Draggable`. No configuration required beyond wrapping the list.

## Architecture

### Data model

Devices are stored in `rack.slots: RackSlot[]` where each slot has `{ startU, deviceId }`. The slots array is sorted by `startU`. After a reorder, `startU` values are recomputed by stacking devices in the new order from U1 (each device gets `startU = sum of uSizes of all preceding devices + 1`). Empty gaps are removed as a natural result.

### Store action

Add `reorderDevices(sourceIndex: number, destinationIndex: number)` to the store. It:
1. Takes a sorted copy of `rack.slots`
2. Applies array reorder (move item from `sourceIndex` to `destinationIndex`)
3. Restacks `startU` values by iterating and accumulating `uSize`
4. Saves to localStorage/server

### RackView changes

- Wrap the segment container div in `DragDropContext` (with `onDragEnd` handler) and `Droppable`
- Device segments get a device-order index (0, 1, 2...) and are wrapped in `Draggable`
- Empty rows render between Draggables as plain elements — they are not draggable and do not receive indices
- `onDragEnd` calls `reorderDevices(result.source.index, result.destination.index)` if destination exists

## Touchpoints

| File | Change |
|---|---|
| `package.json` | Install `@hello-pangea/dnd` |
| `store.ts` | Add `reorderDevices(sourceIndex, destinationIndex)` action |
| `RackView.tsx` | Add `DragDropContext`, `Droppable`, `Draggable` wrappers; wire `onDragEnd` |

No changes to: `RackDevice`, `RackRail`, `rack-preview`, `types/index.ts`.

## Behavior

- Devices are draggable by clicking and holding anywhere on the device row
- Empty rows are not draggable
- Drop reorders devices and restacks positions from U1 (gaps are removed)
- If drag is cancelled (dropped outside, Escape key), no change occurs
- Library handles all animations and placeholder rendering with defaults
