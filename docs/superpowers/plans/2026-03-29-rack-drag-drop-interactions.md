# Rack Drag & Drop Interactions Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the dnd-kit sortable list approach with a U-position-based drag and drop system that supports gaps between devices, live preview during drag, and push-down overflow handling.

**Architecture:** The rack renders from a list of positioned slots. During drag, a pure `computePreview` function calculates what the layout would look like if the device were dropped at the cursor position. The rack re-renders from this preview state in real-time. Devices are `useDraggable`, gaps and devices are `useDroppable`, and dnd-kit core handles sensors and DragOverlay. `@dnd-kit/sortable` is removed entirely.

**Tech Stack:** React 19, TypeScript, Zustand, @dnd-kit/core, Tailwind CSS 4, Vite

**Spec:** `docs/superpowers/specs/2026-03-29-rack-drag-drop-interactions-design.md`

**IMPORTANT:** Before making any code changes, read `rack-manager/BUGS.md` to avoid reintroducing previously fixed issues. After fixing any bugs encountered during implementation, append them to `rack-manager/BUGS.md`.

---

### Task 1: Install vitest and configure

**Files:**
- Modify: `rack-manager/package.json`
- Create: `rack-manager/vitest.config.ts`

- [ ] **Step 1: Install vitest**

```bash
cd rack-manager && npm install -D vitest
```

- [ ] **Step 2: Create vitest config**

Create `rack-manager/vitest.config.ts`:

```typescript
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['src/**/*.test.ts'],
  },
});
```

- [ ] **Step 3: Add test script to package.json**

In `rack-manager/package.json`, add to `"scripts"`:

```json
"test": "vitest run",
"test:watch": "vitest"
```

- [ ] **Step 4: Verify vitest runs**

```bash
cd rack-manager && npm test
```

Expected: vitest runs, reports "no test files found" (or similar). No errors.

- [ ] **Step 5: Commit**

```bash
cd rack-manager && git add package.json package-lock.json vitest.config.ts
git commit -m "chore: add vitest for unit testing"
```

---

### Task 2: Preview engine — computePreview and buildRackSegments (TDD)

The core pure functions that drive the entire drag system. No UI, no React — just logic and types.

**Files:**
- Create: `rack-manager/src/lib/rack-preview.ts`
- Create: `rack-manager/src/lib/rack-preview.test.ts`

- [ ] **Step 1: Write failing tests for computePreview**

Create `rack-manager/src/lib/rack-preview.test.ts`:

```typescript
import { describe, it, expect } from 'vitest';
import { computePreview, buildRackSegments } from './rack-preview';
import type { Device } from '../types';

const devices: Record<string, Device> = {
  switch: { id: 'switch', name: 'Switch', productName: 'Switch', type: 'network', uSize: 1, system: null },
  server: { id: 'server', name: 'Server', productName: 'Server', type: 'system', uSize: 2, system: null },
  ups: { id: 'ups', name: 'UPS', productName: 'UPS', type: 'power', uSize: 2, system: null },
};

describe('computePreview', () => {
  it('moves device into empty gap without shifting neighbors', () => {
    const slots = [
      { startU: 1, deviceId: 'switch' },
      { startU: 4, deviceId: 'server' },
      { startU: 6, deviceId: 'ups' },
    ];
    const result = computePreview(slots, devices, 'ups', 2, 10);
    expect(result.valid).toBe(true);
    expect(result.slots).toEqual([
      { startU: 1, deviceId: 'switch' },
      { startU: 2, deviceId: 'ups' },
      { startU: 4, deviceId: 'server' },
    ]);
  });

  it('pushes neighbors down when device overlaps', () => {
    const slots = [
      { startU: 1, deviceId: 'switch' },
      { startU: 2, deviceId: 'server' },
      { startU: 6, deviceId: 'ups' },
    ];
    const result = computePreview(slots, devices, 'ups', 2, 10);
    expect(result.valid).toBe(true);
    expect(result.slots).toEqual([
      { startU: 1, deviceId: 'switch' },
      { startU: 2, deviceId: 'ups' },
      { startU: 4, deviceId: 'server' },
    ]);
  });

  it('cascades push through multiple devices', () => {
    const slots = [
      { startU: 1, deviceId: 'switch' },
      { startU: 2, deviceId: 'server' },
      { startU: 4, deviceId: 'ups' },
    ];
    const result = computePreview(slots, devices, 'ups', 1, 10);
    expect(result.valid).toBe(true);
    expect(result.slots).toEqual([
      { startU: 1, deviceId: 'ups' },
      { startU: 3, deviceId: 'switch' },
      { startU: 4, deviceId: 'server' },
    ]);
  });

  it('rejects when push would exceed totalU', () => {
    const slots = [
      { startU: 1, deviceId: 'switch' },
      { startU: 2, deviceId: 'server' },
      { startU: 4, deviceId: 'ups' },
    ];
    const result = computePreview(slots, devices, 'ups', 1, 4);
    expect(result.valid).toBe(false);
    expect(result.slots).toEqual(slots);
  });

  it('handles move to end of rack', () => {
    const slots = [
      { startU: 1, deviceId: 'switch' },
      { startU: 2, deviceId: 'ups' },
    ];
    const result = computePreview(slots, devices, 'ups', 8, 10);
    expect(result.valid).toBe(true);
    expect(result.slots).toEqual([
      { startU: 1, deviceId: 'switch' },
      { startU: 8, deviceId: 'ups' },
    ]);
  });

  it('no-ops when device is moved to its current position', () => {
    const slots = [
      { startU: 1, deviceId: 'switch' },
      { startU: 4, deviceId: 'ups' },
    ];
    const result = computePreview(slots, devices, 'ups', 4, 10);
    expect(result.valid).toBe(true);
    expect(result.slots).toEqual([
      { startU: 1, deviceId: 'switch' },
      { startU: 4, deviceId: 'ups' },
    ]);
  });

  it('rejects when device would extend past totalU even without neighbors', () => {
    const slots = [
      { startU: 1, deviceId: 'switch' },
      { startU: 3, deviceId: 'ups' },
    ];
    const result = computePreview(slots, devices, 'ups', 9, 9);
    expect(result.valid).toBe(false);
    expect(result.slots).toEqual(slots);
  });
});

describe('buildRackSegments', () => {
  it('builds segments from slots with gap', () => {
    const slots = [
      { startU: 1, deviceId: 'switch' },
      { startU: 4, deviceId: 'server' },
    ];
    const segments = buildRackSegments(slots, devices, 7);
    expect(segments).toEqual([
      { type: 'device', slot: { startU: 1, deviceId: 'switch' }, device: devices.switch },
      { type: 'gap', startU: 2, uCount: 2 },
      { type: 'device', slot: { startU: 4, deviceId: 'server' }, device: devices.server },
      { type: 'gap', startU: 6, uCount: 2 },
    ]);
  });

  it('handles adjacent devices with no gap', () => {
    const slots = [
      { startU: 1, deviceId: 'switch' },
      { startU: 2, deviceId: 'server' },
    ];
    const segments = buildRackSegments(slots, devices, 5);
    expect(segments).toEqual([
      { type: 'device', slot: { startU: 1, deviceId: 'switch' }, device: devices.switch },
      { type: 'device', slot: { startU: 2, deviceId: 'server' }, device: devices.server },
      { type: 'gap', startU: 4, uCount: 2 },
    ]);
  });

  it('handles empty rack', () => {
    const segments = buildRackSegments([], devices, 5);
    expect(segments).toEqual([
      { type: 'gap', startU: 1, uCount: 5 },
    ]);
  });

  it('handles full rack with no trailing gap', () => {
    const slots = [
      { startU: 1, deviceId: 'switch' },
      { startU: 2, deviceId: 'server' },
    ];
    const segments = buildRackSegments(slots, devices, 3);
    expect(segments).toEqual([
      { type: 'device', slot: { startU: 1, deviceId: 'switch' }, device: devices.switch },
      { type: 'device', slot: { startU: 2, deviceId: 'server' }, device: devices.server },
    ]);
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

```bash
cd rack-manager && npx vitest run src/lib/rack-preview.test.ts
```

Expected: FAIL — module `./rack-preview` not found.

- [ ] **Step 3: Implement computePreview and buildRackSegments**

Create `rack-manager/src/lib/rack-preview.ts`:

```typescript
import type { RackSlot, Device } from '../types';

export interface PreviewResult {
  slots: RackSlot[];
  valid: boolean;
}

export type RackSegment =
  | { type: 'device'; slot: RackSlot; device: Device }
  | { type: 'gap'; startU: number; uCount: number };

/**
 * Compute what the rack layout would look like if `draggedDeviceId`
 * were placed at `targetU`. Overlapping neighbors are pushed down.
 * Returns { valid: false } if the result would overflow totalU.
 */
export function computePreview(
  currentSlots: RackSlot[],
  devices: Record<string, Device>,
  draggedDeviceId: string,
  targetU: number,
  totalU: number,
): PreviewResult {
  const without = currentSlots.filter((s) => s.deviceId !== draggedDeviceId);
  const preview = [...without, { startU: targetU, deviceId: draggedDeviceId }];
  preview.sort((a, b) => a.startU - b.startU);

  for (let i = 1; i < preview.length; i++) {
    const prev = preview[i - 1];
    const prevDevice = devices[prev.deviceId];
    if (!prevDevice) continue;
    const prevEnd = prev.startU + prevDevice.uSize;
    if (preview[i].startU < prevEnd) {
      preview[i] = { ...preview[i], startU: prevEnd };
    }
  }

  const last = preview[preview.length - 1];
  const lastDevice = devices[last.deviceId];
  if (lastDevice && last.startU + lastDevice.uSize - 1 > totalU) {
    return { slots: currentSlots, valid: false };
  }

  return { slots: preview, valid: true };
}

/**
 * Build an ordered list of visual segments (devices and gaps) from slots.
 * Used by RackView to render the rack layout.
 */
export function buildRackSegments(
  slots: RackSlot[],
  devices: Record<string, Device>,
  totalU: number,
): RackSegment[] {
  const segments: RackSegment[] = [];
  let currentU = 1;

  const sorted = [...slots].sort((a, b) => a.startU - b.startU);

  for (const slot of sorted) {
    const device = devices[slot.deviceId];
    if (!device) continue;

    if (slot.startU > currentU) {
      segments.push({ type: 'gap', startU: currentU, uCount: slot.startU - currentU });
    }

    segments.push({ type: 'device', slot, device });
    currentU = slot.startU + device.uSize;
  }

  if (currentU <= totalU) {
    segments.push({ type: 'gap', startU: currentU, uCount: totalU - currentU + 1 });
  }

  return segments;
}
```

- [ ] **Step 4: Run tests to verify they pass**

```bash
cd rack-manager && npx vitest run src/lib/rack-preview.test.ts
```

Expected: all tests PASS.

- [ ] **Step 5: Commit**

```bash
cd rack-manager && git add src/lib/rack-preview.ts src/lib/rack-preview.test.ts
git commit -m "feat: add computePreview and buildRackSegments pure functions with tests"
```

---

### Task 3: Store — add moveDevice and creatingAtU

**Files:**
- Modify: `rack-manager/src/store/store.ts`

- [ ] **Step 1: Read BUGS.md**

Read `rack-manager/BUGS.md` before making changes.

- [ ] **Step 2: Add moveDevice action and creatingAtU state**

In `rack-manager/src/store/store.ts`, add to the `AppStore` interface:

```typescript
creatingAtU: number | null;
moveDevice: (deviceId: string, targetU: number) => boolean;
```

Add to the initial state (inside `return {`):

```typescript
creatingAtU: null,
```

Update `startCreatingDevice` to accept an optional U parameter:

```typescript
startCreatingDevice: (atU?: number) => set({
  creatingDevice: true,
  creatingAtU: atU ?? null,
  creatingGame: false,
  selectedDeviceId: null,
  selectedGameId: null,
}),
```

Update `stopCreating` to clear `creatingAtU`:

```typescript
stopCreating: () => set({ creatingDevice: false, creatingGame: false, creatingAtU: null }),
```

Add the `moveDevice` action:

```typescript
moveDevice: (deviceId, targetU) => {
  const state = get();
  const { rack, devices } = state;
  const without = rack.slots.filter((s) => s.deviceId !== deviceId);
  const preview = [...without, { startU: targetU, deviceId }];
  preview.sort((a, b) => a.startU - b.startU);

  for (let i = 1; i < preview.length; i++) {
    const prev = preview[i - 1];
    const prevDevice = devices[prev.deviceId];
    if (!prevDevice) continue;
    const prevEnd = prev.startU + prevDevice.uSize;
    if (preview[i].startU < prevEnd) {
      preview[i] = { ...preview[i], startU: prevEnd };
    }
  }

  const last = preview[preview.length - 1];
  const lastDevice = devices[last.deviceId];
  if (lastDevice && last.startU + lastDevice.uSize - 1 > rack.totalU) {
    return false;
  }

  const next = { ...state, rack: { ...rack, slots: preview } };
  saveData({ rack: next.rack, devices: next.devices, games: next.games });
  set(next);
  return true;
},
```

- [ ] **Step 3: Keep reorderSlots temporarily**

Do NOT remove `reorderSlots` yet — the old RackView still references it. It will be removed in the cleanup task.

- [ ] **Step 4: Verify build**

```bash
cd rack-manager && npx tsc --noEmit
```

Expected: no type errors.

- [ ] **Step 5: Commit**

```bash
cd rack-manager && git add src/store/store.ts
git commit -m "feat: add moveDevice store action and creatingAtU state"
```

---

### Task 4: Toast component and GhostPlaceholder

**Files:**
- Create: `rack-manager/src/components/Rack/Toast.tsx`
- Create: `rack-manager/src/components/Rack/GhostPlaceholder.tsx`

- [ ] **Step 1: Create Toast component**

Create `rack-manager/src/components/Rack/Toast.tsx`:

```tsx
import { useEffect, useState } from 'react';

interface ToastProps {
  message: string | null;
  onDismiss: () => void;
  duration?: number;
}

export function Toast({ message, onDismiss, duration = 3000 }: ToastProps) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!message) {
      setVisible(false);
      return;
    }
    setVisible(true);
    const timer = setTimeout(() => {
      setVisible(false);
      setTimeout(onDismiss, 300);
    }, duration);
    return () => clearTimeout(timer);
  }, [message, duration, onDismiss]);

  if (!message) return null;

  return (
    <div
      className={`fixed bottom-6 left-1/2 -translate-x-1/2 z-[9999] px-4 py-2.5 rounded-lg bg-status-red-bg border border-status-red-text/30 text-status-red-text text-[12px] font-medium shadow-lg transition-opacity duration-300 ${visible ? 'opacity-100' : 'opacity-0'}`}
      role="alert"
    >
      {message}
    </div>
  );
}
```

- [ ] **Step 2: Create GhostPlaceholder component**

Create `rack-manager/src/components/Rack/GhostPlaceholder.tsx`:

```tsx
import { RACK_SPACING_PX, SVG_W, U_H } from './rack-constants';

interface GhostPlaceholderProps {
  uSize: number;
  deviceName: string;
}

export function GhostPlaceholder({ uSize, deviceName }: GhostPlaceholderProps) {
  return (
    <div
      className="rounded-sm border-2 border-dashed border-accent bg-accent/10 flex items-center justify-center"
      style={{ aspectRatio: `${SVG_W} / ${uSize * U_H}` }}
    >
      <span className="text-accent text-[11px] font-medium">{deviceName} ({uSize}U)</span>
    </div>
  );
}
```

- [ ] **Step 3: Verify build**

```bash
cd rack-manager && npx tsc --noEmit
```

Expected: no type errors.

- [ ] **Step 4: Commit**

```bash
cd rack-manager && git add src/components/Rack/Toast.tsx src/components/Rack/GhostPlaceholder.tsx
git commit -m "feat: add Toast and GhostPlaceholder components"
```

---

### Task 5: RackDndContext — shared context type and provider

**Files:**
- Create: `rack-manager/src/components/Rack/RackDndContext.tsx`

- [ ] **Step 1: Create context definition**

Create `rack-manager/src/components/Rack/RackDndContext.tsx`:

```tsx
import { createContext, useContext } from 'react';
import type { RackSlot } from '../../types';

export interface RackDndState {
  /** ID of the device currently being dragged, or null */
  draggedDeviceId: string | null;
  /** Preview layout slots when hovering over a drop zone, or null */
  previewSlots: RackSlot[] | null;
  /** Whether the current preview is a valid drop (fits in rack) */
  previewValid: boolean;
  /** The target U for the current preview */
  previewTargetU: number | null;
}

const RackDndCtx = createContext<RackDndState>({
  draggedDeviceId: null,
  previewSlots: null,
  previewValid: true,
  previewTargetU: null,
});

export const RackDndProvider = RackDndCtx.Provider;

export function useRackDnd(): RackDndState {
  return useContext(RackDndCtx);
}
```

- [ ] **Step 2: Verify build**

```bash
cd rack-manager && npx tsc --noEmit
```

Expected: no type errors.

- [ ] **Step 3: Commit**

```bash
cd rack-manager && git add src/components/Rack/RackDndContext.tsx
git commit -m "feat: add RackDndContext for drag state sharing"
```

---

### Task 6: RackDevice — draggable device component (replaces RackSlot)

**Files:**
- Create: `rack-manager/src/components/Rack/RackDevice.tsx`

This replaces `RackSlot.tsx`. Uses `useDraggable` from `@dnd-kit/core` instead of `useSortable` from `@dnd-kit/sortable`.

- [ ] **Step 1: Create RackDevice component**

Create `rack-manager/src/components/Rack/RackDevice.tsx`:

```tsx
import { useDraggable } from '@dnd-kit/core';
import type { Device } from '../../types';
import { DeviceSVG } from '../SVG/generator';
import { useRackDnd } from './RackDndContext';

interface RackDeviceProps {
  device: Device;
  isSelected: boolean;
  onClick: () => void;
}

export function RackDevice({ device, isSelected, onClick }: RackDeviceProps) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: device.id,
  });

  const { draggedDeviceId } = useRackDnd();
  const isBeingDragged = draggedDeviceId === device.id;
  const isShelf = device.type === 'shelf';

  return (
    <div
      ref={setNodeRef}
      className={`select-none [-webkit-touch-callout:none] [&_svg]:block [&_svg]:w-full [&_svg]:h-auto rounded-sm ${isSelected && !isDragging ? 'outline-2 outline-accent -outline-offset-1 shadow-[0_0_12px_var(--accent-glow)]' : ''}`}
      style={{
        position: 'relative',
        cursor: isDragging ? 'grabbing' : 'grab',
      }}
      aria-label={`${device.name} - ${device.productName}, ${device.uSize}U`}
      onClick={onClick}
      {...attributes}
      {...listeners}
    >
      <div className={`overflow-hidden rounded-sm ${isBeingDragged ? 'invisible' : ''} ${isShelf ? 'shadow-[inset_0_-3px_0_0_rgba(0,0,0,0.10)]' : 'shadow-[inset_0_0_0_1px_rgba(0,0,0,0.10)]'}`}>
        <DeviceSVG name={device.name} productName={device.productName} uSize={device.uSize} />
      </div>
    </div>
  );
}

/** Overlay shown in the DragOverlay while dragging */
export function RackDeviceOverlay({ device, width }: { device: Device; width: number | null }) {
  const isShelf = device.type === 'shelf';
  return (
    <div style={{ width: width ?? undefined, cursor: 'grabbing' }}>
      <div className={`overflow-hidden rounded-sm pointer-events-none leading-none [&_svg]:block [&_svg]:w-full [&_svg]:h-auto ${isShelf ? 'shadow-[inset_0_-3px_0_0_rgba(0,0,0,0.10),0_4px_16px_rgba(0,0,0,0.25)]' : 'shadow-[inset_0_0_0_1px_rgba(0,0,0,0.10),0_4px_16px_rgba(0,0,0,0.25)]'}`}>
        <DeviceSVG name={device.name} productName={device.productName} uSize={device.uSize} />
      </div>
    </div>
  );
}
```

Note: `isBeingDragged` makes the device `invisible` (keeps layout space) rather than `opacity-40`. The old approach showed a faded ghost at the origin; the new approach hides the origin entirely since the preview system handles the ghost at the target.

- [ ] **Step 2: Verify build**

```bash
cd rack-manager && npx tsc --noEmit
```

Expected: no type errors.

- [ ] **Step 3: Commit**

```bash
cd rack-manager && git add src/components/Rack/RackDevice.tsx
git commit -m "feat: add RackDevice component using useDraggable"
```

---

### Task 7: DropZoneGap — droppable empty regions

**Files:**
- Create: `rack-manager/src/components/Rack/DropZoneGap.tsx`

- [ ] **Step 1: Create DropZoneGap component**

Create `rack-manager/src/components/Rack/DropZoneGap.tsx`:

```tsx
import { useDroppable } from '@dnd-kit/core';
import { RAIL_W, SVG_W, U_H, RACK_SPACING_PX } from './rack-constants';
import { RackRailSegment } from './RackRail';
import { useRackDnd } from './RackDndContext';
import { GhostPlaceholder } from './GhostPlaceholder';
import { useStore } from '../../store/store';

interface DropZoneGapProps {
  startU: number;
  uCount: number;
  onClickU: (u: number) => void;
}

export function DropZoneGap({ startU, uCount, onClickU }: DropZoneGapProps) {
  const { setNodeRef, isOver } = useDroppable({ id: `gap-${startU}` });
  const { draggedDeviceId, previewTargetU } = useRackDnd();
  const devices = useStore((s) => s.devices);

  const draggedDevice = draggedDeviceId ? devices[draggedDeviceId] : null;
  const showGhost = isOver && draggedDevice && previewTargetU !== null;

  return (
    <div ref={setNodeRef}>
      {showGhost ? (
        <div
          className="grid min-w-0"
          style={{ gridTemplateColumns: `${RAIL_W}fr ${SVG_W}fr ${RAIL_W}fr` }}
        >
          <RackRailSegment uSize={draggedDevice.uSize} startU={previewTargetU} side="left" />
          <div
            className="bg-rack-bg"
            style={{
              paddingLeft: RACK_SPACING_PX,
              paddingRight: RACK_SPACING_PX,
              paddingTop: RACK_SPACING_PX / 2,
              paddingBottom: RACK_SPACING_PX / 2,
            }}
          >
            <GhostPlaceholder uSize={draggedDevice.uSize} deviceName={draggedDevice.name} />
          </div>
          <RackRailSegment uSize={draggedDevice.uSize} startU={previewTargetU} side="right" />
        </div>
      ) : (
        Array.from({ length: uCount }, (_, i) => (
          <div
            key={i}
            className="grid min-w-0"
            style={{ gridTemplateColumns: `${RAIL_W}fr ${SVG_W}fr ${RAIL_W}fr` }}
          >
            <RackRailSegment uSize={1} startU={startU + i} side="left" />
            <div
              className="bg-rack-bg"
              style={{
                paddingLeft: RACK_SPACING_PX,
                paddingRight: RACK_SPACING_PX,
                paddingTop: RACK_SPACING_PX / 2,
                paddingBottom: RACK_SPACING_PX / 2,
              }}
            >
              <button
                style={{ aspectRatio: `${SVG_W} / ${U_H}` }}
                className="rounded-sm flex items-center justify-center cursor-pointer bg-transparent w-full border border-transparent hover:border-border-secondary transition-colors"
                onClick={() => onClickU(startU + i)}
                aria-label={`Empty U${startU + i} - click to add device`}
              />
            </div>
            <RackRailSegment uSize={1} startU={startU + i} side="right" />
          </div>
        ))
      )}
    </div>
  );
}
```

- [ ] **Step 2: Verify build**

```bash
cd rack-manager && npx tsc --noEmit
```

Expected: no type errors.

- [ ] **Step 3: Commit**

```bash
cd rack-manager && git add src/components/Rack/DropZoneGap.tsx
git commit -m "feat: add DropZoneGap droppable component for empty U regions"
```

---

### Task 8: RackDndProvider — DndContext wrapper with preview logic

This is the orchestration layer. Wraps the rack in a DndContext, computes preview state on hover, manages drag lifecycle.

**Files:**
- Create: `rack-manager/src/components/Rack/RackDndWrapper.tsx`

- [ ] **Step 1: Create RackDndWrapper component**

Create `rack-manager/src/components/Rack/RackDndWrapper.tsx`:

```tsx
import { useState, useCallback, useRef, useMemo, useEffect } from 'react';
import {
  DndContext,
  DragOverlay,
  closestCenter,
  MouseSensor,
  TouchSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
  type DragStartEvent,
  type DragOverEvent,
  type DragEndEvent,
} from '@dnd-kit/core';
import { useStore } from '../../store/store';
import { RackDndProvider } from './RackDndContext';
import { RackDeviceOverlay } from './RackDevice';
import { Toast } from './Toast';
import { computePreview } from '../../lib/rack-preview';

interface Props {
  children: React.ReactNode;
}

export function RackDndWrapper({ children }: Props) {
  const rack = useStore((s) => s.rack);
  const devices = useStore((s) => s.devices);
  const moveDevice = useStore((s) => s.moveDevice);

  const [draggedDeviceId, setDraggedDeviceId] = useState<string | null>(null);
  const [targetU, setTargetU] = useState<number | null>(null);
  const [overlayWidth, setOverlayWidth] = useState<number | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const pointerYRef = useRef<number>(0);

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 8 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 300, tolerance: 8 } }),
    useSensor(KeyboardSensor),
  );

  // Track pointer Y for top/bottom half detection on device droppables
  useEffect(() => {
    if (!draggedDeviceId) return;
    document.body.style.cursor = 'grabbing';
    function onPointerMove(e: PointerEvent) {
      pointerYRef.current = e.clientY;
    }
    function onTouchMove(e: TouchEvent) {
      pointerYRef.current = e.touches[0].clientY;
    }
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('touchmove', onTouchMove);
    return () => {
      document.body.style.cursor = '';
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('touchmove', onTouchMove);
    };
  }, [draggedDeviceId]);

  const previewResult = useMemo(() => {
    if (!draggedDeviceId || targetU === null) return null;
    return computePreview(rack.slots, devices, draggedDeviceId, targetU, rack.totalU);
  }, [draggedDeviceId, targetU, rack.slots, devices, rack.totalU]);

  function resolveTargetU(overId: string): number | null {
    if (!draggedDeviceId) return null;

    // Gap zone: "gap-{startU}"
    if (typeof overId === 'string' && overId.startsWith('gap-')) {
      return parseInt(overId.split('-')[1], 10);
    }

    // Device zone: use top/bottom half of the element
    const deviceId = String(overId);
    const slot = rack.slots.find((s) => s.deviceId === deviceId);
    if (!slot) return null;
    const device = devices[deviceId];
    if (!device) return null;

    // Find the droppable element to determine top/bottom half
    const el = document.querySelector(`[data-device-id="${deviceId}"]`);
    if (!el) return slot.startU;
    const rect = el.getBoundingClientRect();
    const midY = rect.top + rect.height / 2;
    if (pointerYRef.current < midY) {
      return slot.startU;
    }
    return slot.startU + device.uSize;
  }

  function handleDragStart(event: DragStartEvent) {
    const id = String(event.active.id);
    if (!devices[id]) return;

    // Measure element width for overlay
    const el = event.activatorEvent.target as HTMLElement;
    let nodeEl = el;
    while (nodeEl.parentElement && !nodeEl.hasAttribute('data-device-id')) {
      nodeEl = nodeEl.parentElement;
    }
    setOverlayWidth(nodeEl.getBoundingClientRect().width);
    setDraggedDeviceId(id);
    if (navigator.vibrate) navigator.vibrate(20);
  }

  function handleDragOver(event: DragOverEvent) {
    const { over } = event;
    if (!over) {
      setTargetU(null);
      return;
    }
    const newTargetU = resolveTargetU(String(over.id));
    setTargetU(newTargetU);
  }

  function handleDragEnd(event: DragEndEvent) {
    const { over } = event;
    if (draggedDeviceId && over && targetU !== null && previewResult) {
      if (previewResult.valid) {
        moveDevice(draggedDeviceId, targetU);
      } else {
        setToastMessage('Not enough room -- device would exceed rack capacity');
      }
    }
    setDraggedDeviceId(null);
    setTargetU(null);
    setOverlayWidth(null);
  }

  function handleDragCancel() {
    setDraggedDeviceId(null);
    setTargetU(null);
    setOverlayWidth(null);
  }

  const dismissToast = useCallback(() => setToastMessage(null), []);

  const draggedDevice = draggedDeviceId ? devices[draggedDeviceId] : null;

  const dndState = useMemo(() => ({
    draggedDeviceId,
    previewSlots: previewResult?.slots ?? null,
    previewValid: previewResult?.valid ?? true,
    previewTargetU: targetU,
  }), [draggedDeviceId, previewResult, targetU]);

  return (
    <RackDndProvider value={dndState}>
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragStart={handleDragStart}
        onDragOver={handleDragOver}
        onDragEnd={handleDragEnd}
        onDragCancel={handleDragCancel}
        autoScroll={{ threshold: { x: 0, y: 0.2 }, interval: 5 }}
      >
        {children}
        <DragOverlay dropAnimation={null}>
          {draggedDevice ? (
            <RackDeviceOverlay device={draggedDevice} width={overlayWidth} />
          ) : null}
        </DragOverlay>
      </DndContext>
      <Toast message={toastMessage} onDismiss={dismissToast} />
    </RackDndProvider>
  );
}
```

- [ ] **Step 2: Verify build**

```bash
cd rack-manager && npx tsc --noEmit
```

Expected: no type errors.

- [ ] **Step 3: Commit**

```bash
cd rack-manager && git add src/components/Rack/RackDndWrapper.tsx
git commit -m "feat: add RackDndWrapper with preview computation and drag lifecycle"
```

---

### Task 9: Rewrite RackView — rendering from segments

Strip RackView down to pure rendering. Remove all drag orchestration, overlay code, sortable imports. Use `buildRackSegments` for layout and `useRackDnd` for preview state.

**Files:**
- Modify: `rack-manager/src/components/Rack/RackView.tsx`

- [ ] **Step 1: Read BUGS.md**

Read `rack-manager/BUGS.md` before making changes to avoid reintroducing fixed issues. Key bugs to watch for:
- Bug 4: Rail U labels must be per-device grid segments (not single stretched SVG)
- Bug 5: Use fixed `RACK_SPACING_PX` for spacing (not percentage)
- Bug 8: No flex gap between rows; use bg-rack-bg wrapper with half padding top/bottom

- [ ] **Step 2: Rewrite RackView.tsx**

Replace the entire contents of `rack-manager/src/components/Rack/RackView.tsx` with:

```tsx
import { useState } from 'react';
import { ScrollArea } from 'radix-ui';
import { useDroppable } from '@dnd-kit/core';
import { useStore } from '../../store/store';
import { useRackDnd } from './RackDndContext';
import { RackDndWrapper } from './RackDndWrapper';
import { RackDevice } from './RackDevice';
import { RackRailSegment } from './RackRail';
import { GhostPlaceholder } from './GhostPlaceholder';
import { DropZoneGap } from './DropZoneGap';
import { RAIL_W, SVG_W, RACK_SPACING_PX } from './rack-constants';
import { buildRackSegments } from '../../lib/rack-preview';

function RackRow({
  uSize,
  startU,
  children,
}: {
  uSize: number;
  startU: number;
  children: React.ReactNode;
}) {
  return (
    <div
      className="grid min-w-0"
      style={{ gridTemplateColumns: `${RAIL_W}fr ${SVG_W}fr ${RAIL_W}fr` }}
    >
      <RackRailSegment uSize={uSize} startU={startU} side="left" />
      <div
        className="bg-rack-bg"
        style={{
          paddingLeft: RACK_SPACING_PX,
          paddingRight: RACK_SPACING_PX,
          paddingTop: RACK_SPACING_PX / 2,
          paddingBottom: RACK_SPACING_PX / 2,
        }}
      >
        {children}
      </div>
      <RackRailSegment uSize={uSize} startU={startU} side="right" />
    </div>
  );
}

/** Droppable wrapper for each device row */
function DroppableDeviceRow({
  device,
  isSelected,
  startU,
  onSelect,
}: {
  device: import('../../types').Device;
  isSelected: boolean;
  startU: number;
  onSelect: () => void;
}) {
  const { setNodeRef } = useDroppable({ id: device.id });

  return (
    <div ref={setNodeRef} data-device-id={device.id}>
      <RackRow uSize={device.uSize} startU={startU}>
        <RackDevice
          device={device}
          isSelected={isSelected}
          onClick={onSelect}
        />
      </RackRow>
    </div>
  );
}

function RackContent() {
  const rack = useStore((s) => s.rack);
  const devices = useStore((s) => s.devices);
  const selectedDeviceId = useStore((s) => s.selectedDeviceId);
  const selectDevice = useStore((s) => s.selectDevice);
  const startCreatingDevice = useStore((s) => s.startCreatingDevice);
  const creatingDevice = useStore((s) => s.creatingDevice);
  const setTotalU = useStore((s) => s.setTotalU);

  const [editingU, setEditingU] = useState(false);
  const [uInput, setUInput] = useState(String(rack.totalU));

  const { draggedDeviceId, previewSlots } = useRackDnd();

  // During drag, render from preview layout (with dragged device removed if no preview yet)
  const displaySlots = (() => {
    if (!draggedDeviceId) return rack.slots;
    if (previewSlots) return previewSlots;
    return rack.slots.filter((s) => s.deviceId !== draggedDeviceId);
  })();

  const segments = buildRackSegments(displaySlots, devices, rack.totalU);

  const usedU = rack.slots.reduce((sum, slot) => {
    const dev = devices[slot.deviceId];
    return sum + (dev ? dev.uSize : 0);
  }, 0);

  function handleUSubmit() {
    const val = parseInt(uInput, 10);
    if (!isNaN(val) && val >= usedU && val <= 50) {
      setTotalU(val);
    } else {
      setUInput(String(rack.totalU));
    }
    setEditingU(false);
  }

  return (
    <ScrollArea.Root className="flex-1 min-h-0">
      <ScrollArea.Viewport className="h-full w-full">
        <div className="p-5 pb-0">
          <div className="flex items-center justify-between mb-4">
            <span className="text-[10px] uppercase tracking-widest text-text-muted">
              {editingU ? (
                <form
                  className="inline-flex items-center gap-0.5"
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleUSubmit();
                  }}
                >
                  <input
                    type="number"
                    min={usedU || 1}
                    max="50"
                    value={uInput}
                    onChange={(e) => setUInput(e.target.value)}
                    onBlur={handleUSubmit}
                    onKeyDown={(e) => {
                      if (e.key === 'Escape') {
                        setUInput(String(rack.totalU));
                        setEditingU(false);
                      }
                    }}
                    autoFocus
                    aria-label="Rack U size"
                    className="w-7 bg-bg-secondary rounded text-[10px] uppercase tracking-widest text-text-muted font-medium text-center focus:outline-none [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none [-moz-appearance:textfield]"
                  />
                  <span>U Rack</span>
                </form>
              ) : (
                <button
                  type="button"
                  className="text-[10px] uppercase tracking-widest text-text-muted font-medium cursor-pointer hover:underline bg-transparent p-0 focus:outline-2 focus:outline-accent focus:outline-offset-2"
                  onClick={() => {
                    setUInput(String(rack.totalU));
                    setEditingU(true);
                  }}
                  aria-label={`Rack size: ${rack.totalU}U, ${usedU}U used. Click to edit`}
                >
                  {rack.totalU}U Rack &mdash; {usedU}U Used
                </button>
              )}
            </span>
            <button
              type="button"
              className="px-4 py-1.5 bg-accent border-none rounded-full text-white text-[11px] font-semibold hover:opacity-90 transition-opacity"
              onClick={() => startCreatingDevice()}
            >
              + Add Device
            </button>
          </div>
        </div>
        <div
          className="flex flex-col items-center px-4 py-8 md:px-6 md:py-12 min-h-full before:flex-1 after:flex-1 before:content-[''] after:content-[''] transition-transform duration-300 ease-out"
          style={{
            transform:
              selectedDeviceId || creatingDevice
                ? 'translateX(-220px)'
                : 'translateX(0)',
          }}
        >
          <div className="w-full max-w-125">
            <div
              className="flex flex-col border-y-2 border-rack-rail-bg rounded overflow-hidden bg-rack-rail-bg select-none [&_svg]:select-none [&_svg]:pointer-events-none [-webkit-touch-callout:none]"
              style={{
                paddingTop: RACK_SPACING_PX / 2,
                paddingBottom: RACK_SPACING_PX / 2,
              }}
            >
              <span className="sr-only">
                Drag devices to rearrange them in the rack
              </span>
              {segments.map((segment) => {
                if (segment.type === 'gap') {
                  return (
                    <DropZoneGap
                      key={`gap-${segment.startU}`}
                      startU={segment.startU}
                      uCount={segment.uCount}
                      onClickU={(u) => startCreatingDevice(u)}
                    />
                  );
                }
                const { slot, device } = segment;

                // During drag, the dragged device in previewSlots renders as ghost
                if (draggedDeviceId === device.id && previewSlots) {
                  return (
                    <div key={device.id}>
                      <RackRow uSize={device.uSize} startU={slot.startU}>
                        <GhostPlaceholder
                          uSize={device.uSize}
                          deviceName={device.name}
                        />
                      </RackRow>
                    </div>
                  );
                }

                return (
                  <DroppableDeviceRow
                    key={device.id}
                    device={device}
                    isSelected={selectedDeviceId === device.id}
                    startU={slot.startU}
                    onSelect={() => selectDevice(device.id)}
                  />
                );
              })}
            </div>
          </div>
        </div>
      </ScrollArea.Viewport>
      <ScrollArea.Scrollbar
        orientation="vertical"
        className="flex touch-none select-none p-0.5 transition-colors w-2.5 hover:bg-bg-secondary"
      >
        <ScrollArea.Thumb className="relative flex-1 rounded-full bg-border-primary" />
      </ScrollArea.Scrollbar>
    </ScrollArea.Root>
  );
}

export function RackView() {
  return (
    <RackDndWrapper>
      <RackContent />
    </RackDndWrapper>
  );
}
```

- [ ] **Step 3: Verify build**

```bash
cd rack-manager && npx tsc --noEmit
```

Expected: no type errors. There may be warnings about the old RackSlot import being unused elsewhere — that's fine, it gets cleaned up next.

- [ ] **Step 4: Verify the app loads in browser**

```bash
cd rack-manager && npm run dev
```

Open the dev URL. Verify:
- Rack renders with devices at their correct positions
- Empty U slots show with rail markings
- Devices can be dragged
- Drag overlay follows cursor
- Ghost appears at drop target
- Dropping moves the device
- Clicking empty space opens detail sheet
- Selection (click device) still works
- Visual appearance matches the old design

- [ ] **Step 5: Commit**

```bash
cd rack-manager && git add src/components/Rack/RackView.tsx
git commit -m "feat: rewrite RackView with position-based drag-drop and live preview"
```

---

### Task 10: Update DetailSheet to use creatingAtU

**Files:**
- Modify: `rack-manager/src/components/Detail/DetailSheet.tsx`

- [ ] **Step 1: Use creatingAtU in DetailSheet**

In `rack-manager/src/components/Detail/DetailSheet.tsx`, add `creatingAtU` to the store subscription:

Replace:

```tsx
const creatingDevice = useStore((s) => s.creatingDevice);
```

With:

```tsx
const creatingDevice = useStore((s) => s.creatingDevice);
const creatingAtU = useStore((s) => s.creatingAtU);
```

In the `handleSave` function, replace the `findFirstAvailableU()` call:

Replace:

```tsx
const startU = findFirstAvailableU();
if (startU === -1) return;
```

With:

```tsx
const startU = creatingAtU ?? findFirstAvailableU();
if (startU === -1) return;
```

- [ ] **Step 2: Verify build**

```bash
cd rack-manager && npx tsc --noEmit
```

Expected: no type errors.

- [ ] **Step 3: Test in browser**

Open the dev server. Click an empty U slot in the rack. Verify the detail sheet opens. Add a device. Verify it appears at the U position you clicked, not just at the first available slot.

- [ ] **Step 4: Commit**

```bash
cd rack-manager && git add src/components/Detail/DetailSheet.tsx
git commit -m "feat: pre-fill device startU from clicked empty slot position"
```

---

### Task 11: Remove @dnd-kit/sortable and clean up old code

**Files:**
- Modify: `rack-manager/package.json`
- Delete: `rack-manager/src/components/Rack/RackSlot.tsx`
- Delete: `rack-manager/src/components/Rack/AddDeviceDialog.tsx` (unused)
- Modify: `rack-manager/src/store/store.ts` (remove `reorderSlots`)

- [ ] **Step 1: Remove @dnd-kit/sortable package**

```bash
cd rack-manager && npm uninstall @dnd-kit/sortable @dnd-kit/utilities
```

- [ ] **Step 2: Remove old RackSlot.tsx**

Delete `rack-manager/src/components/Rack/RackSlot.tsx`.

- [ ] **Step 3: Remove unused AddDeviceDialog.tsx**

Delete `rack-manager/src/components/Rack/AddDeviceDialog.tsx` (if it exists and is not imported anywhere).

First check if it's imported:

```bash
cd rack-manager && grep -r "AddDeviceDialog" src/ --include="*.tsx" --include="*.ts"
```

If no imports found, delete it.

- [ ] **Step 4: Remove reorderSlots from store**

In `rack-manager/src/store/store.ts`:

1. Remove `reorderSlots: (slots: RackSlot[]) => void;` from the `AppStore` interface
2. Remove the `reorderSlots` implementation
3. Verify no other files reference `reorderSlots`:

```bash
cd rack-manager && grep -r "reorderSlots" src/ --include="*.tsx" --include="*.ts"
```

If any references remain, remove them.

- [ ] **Step 5: Verify build**

```bash
cd rack-manager && npx tsc --noEmit && npm run build
```

Expected: clean build, no errors.

- [ ] **Step 6: Run tests**

```bash
cd rack-manager && npm test
```

Expected: all tests pass.

- [ ] **Step 7: Full manual verification**

Open the dev server and verify the complete interaction:

1. **Idle**: devices render at correct U positions, grab cursor on hover
2. **Empty slots**: faint grid lines, rails show U numbers, clickable
3. **Drag start**: device origin becomes empty, overlay follows cursor
4. **Drag over gap**: ghost appears at gap, correct size
5. **Drag over device top half**: ghost inserts above, neighbors preview shift
6. **Drag over device bottom half**: ghost inserts below, neighbors preview shift
7. **Drop valid**: device lands at new position, accent glow fades
8. **Drop overflow**: device snaps back, toast appears
9. **Cancel (Escape)**: device returns to origin, no toast
10. **Click empty slot**: detail sheet opens with correct startU
11. **Selection**: click device selects it, accent border + glow
12. **Mobile**: touch drag works (300ms hold), haptic feedback

- [ ] **Step 8: Commit**

```bash
cd rack-manager && git add -A
git commit -m "refactor: remove @dnd-kit/sortable and clean up old drag implementation"
```

- [ ] **Step 9: Document any bugs found**

If any issues were found and fixed during verification, append them to `rack-manager/BUGS.md` using the format:

```markdown
### Title
- **Problem:** description
- **Fix:** what was changed
- **Key files:** affected files
```
