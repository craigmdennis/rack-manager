# Rack Drag-and-Drop Reorder Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add drag-and-drop reordering of rack devices using `@hello-pangea/dnd` with library defaults.

**Architecture:** A pure `reorderSlots` function handles the data transformation (array reorder + `startU` restack). The store calls it via a new `reorderDevices` action. `RackView` wraps the segment list in `DragDropContext` + `Droppable`, and each device segment in a `Draggable`.

**Tech Stack:** `@hello-pangea/dnd`, Zustand, Vitest, React 19, TypeScript

---

## File Map

| File | Change |
|---|---|
| `rack-manager/package.json` | Add `@hello-pangea/dnd` dependency |
| `rack-manager/src/lib/rack-preview.ts` | Add `reorderSlots` pure function |
| `rack-manager/src/lib/rack-preview.test.ts` | Add tests for `reorderSlots` |
| `rack-manager/src/store/store.ts` | Add `reorderDevices` to interface + implementation |
| `rack-manager/src/components/Rack/RackView.tsx` | Add DnD wrappers, wire `onDragEnd` |

---

## Task 1: Install `@hello-pangea/dnd`

**Files:**
- Modify: `rack-manager/package.json`
- Modify: `rack-manager/package-lock.json` (auto-generated)

- [ ] **Step 1: Install the package**

```bash
cd rack-manager && npm install @hello-pangea/dnd
```

Expected output ends with: `added N packages` and no errors. The package ships its own TypeScript types — no `@types/` install needed.

- [ ] **Step 2: Commit**

```bash
git add rack-manager/package.json rack-manager/package-lock.json
git commit -m "chore: install @hello-pangea/dnd"
```

---

## Task 2: Add `reorderSlots` pure function + tests

**Files:**
- Modify: `rack-manager/src/lib/rack-preview.ts`
- Modify: `rack-manager/src/lib/rack-preview.test.ts`

- [ ] **Step 1: Write the failing tests**

Open `rack-manager/src/lib/rack-preview.test.ts`. Add this import at the top (alongside the existing `buildRackSegments` import):

```ts
import { buildRackSegments, reorderSlots } from './rack-preview';
```

Then append this `describe` block at the end of the file (after the existing `buildRackSegments` describe block):

```ts
describe('reorderSlots', () => {
  it('moves a device to the top and restacks startU', () => {
    const slots = [
      { startU: 1, deviceId: 'switch' },  // 1U
      { startU: 2, deviceId: 'server' },  // 2U
      { startU: 4, deviceId: 'ups' },     // 2U
    ];
    // move ups (index 2) to top (index 0)
    const result = reorderSlots(slots, devices, 2, 0);
    expect(result).toEqual([
      { startU: 1, deviceId: 'ups' },
      { startU: 3, deviceId: 'switch' },
      { startU: 4, deviceId: 'server' },
    ]);
  });

  it('moves a device to the bottom and restacks startU', () => {
    const slots = [
      { startU: 1, deviceId: 'switch' },  // 1U
      { startU: 2, deviceId: 'server' },  // 2U
      { startU: 4, deviceId: 'ups' },     // 2U
    ];
    // move switch (index 0) to bottom (index 2)
    const result = reorderSlots(slots, devices, 0, 2);
    expect(result).toEqual([
      { startU: 1, deviceId: 'server' },
      { startU: 3, deviceId: 'ups' },
      { startU: 5, deviceId: 'switch' },
    ]);
  });

  it('returns same stacked order when source equals destination', () => {
    const slots = [
      { startU: 1, deviceId: 'switch' },
      { startU: 4, deviceId: 'server' },  // gap before it (startU 4 not 2)
    ];
    // move switch (index 0) to index 0 — no change in order, but gaps removed
    const result = reorderSlots(slots, devices, 0, 0);
    expect(result).toEqual([
      { startU: 1, deviceId: 'switch' },
      { startU: 2, deviceId: 'server' },
    ]);
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

```bash
cd rack-manager && npm test
```

Expected: 3 failures, all reporting `reorderSlots is not a function` or similar import error.

- [ ] **Step 3: Implement `reorderSlots` in `rack-preview.ts`**

Open `rack-manager/src/lib/rack-preview.ts`. The `RackSlot` and `Device` imports are already on line 1 — no changes needed there. Add this function at the end of the file:

```ts
export function reorderSlots(
  slots: RackSlot[],
  devices: Record<string, Device>,
  sourceIndex: number,
  destinationIndex: number
): RackSlot[] {
  const sorted = [...slots].sort((a, b) => a.startU - b.startU);
  const [moved] = sorted.splice(sourceIndex, 1);
  sorted.splice(destinationIndex, 0, moved);

  let currentU = 1;
  return sorted.map((slot) => {
    const startU = currentU;
    currentU += devices[slot.deviceId].uSize;
    return { ...slot, startU };
  });
}
```

- [ ] **Step 4: Run tests to verify they pass**

```bash
cd rack-manager && npm test
```

Expected: all tests pass, including the existing `buildRackSegments` tests.

- [ ] **Step 5: Commit**

```bash
git add rack-manager/src/lib/rack-preview.ts rack-manager/src/lib/rack-preview.test.ts
git commit -m "feat: add reorderSlots pure function"
```

---

## Task 3: Add `reorderDevices` action to store

**Files:**
- Modify: `rack-manager/src/store/store.ts`

- [ ] **Step 1: Add the import**

Open `rack-manager/src/store/store.ts`. The first import line already imports from `../types`. Add `reorderSlots` to the existing import from `rack-preview` — or add a new import if one doesn't exist yet:

```ts
import { reorderSlots } from '../lib/rack-preview';
```

- [ ] **Step 2: Add `reorderDevices` to the `AppStore` interface**

In the `interface AppStore extends AppData` block, add this line to the `// Rack` section (alongside `setTotalU`, `addDevice`, etc.):

```ts
reorderDevices: (sourceIndex: number, destinationIndex: number) => void;
```

- [ ] **Step 3: Add the implementation**

In the `return { ... }` block of `create<AppStore>`, add this action in the Rack section (after `updateDevice`):

```ts
reorderDevices: (sourceIndex, destinationIndex) => {
  set((state) => {
    const slots = reorderSlots(state.rack.slots, state.devices, sourceIndex, destinationIndex);
    const next = { ...state, rack: { ...state.rack, slots } };
    saveData({ rack: next.rack, devices: next.devices, games: next.games });
    return next;
  });
},
```

- [ ] **Step 4: Verify the project still builds**

```bash
cd rack-manager && npm run build
```

Expected: build succeeds with no TypeScript errors.

- [ ] **Step 5: Commit**

```bash
git add rack-manager/src/store/store.ts
git commit -m "feat: add reorderDevices store action"
```

---

## Task 4: Add DnD wrappers to RackView

**Files:**
- Modify: `rack-manager/src/components/Rack/RackView.tsx`

- [ ] **Step 1: Add imports**

Open `rack-manager/src/components/Rack/RackView.tsx`. Add this import after the existing imports:

```ts
import { DragDropContext, Droppable, Draggable, type DropResult } from '@hello-pangea/dnd';
```

- [ ] **Step 2: Subscribe to `reorderDevices` from the store**

Inside the `RackView` function body, alongside the existing `useStore` calls, add:

```ts
const reorderDevices = useStore((s) => s.reorderDevices);
```

- [ ] **Step 3: Add the `handleDragEnd` handler**

Inside `RackView`, after the `handleUSubmit` function, add:

```ts
function handleDragEnd(result: DropResult) {
  if (!result.destination) return;
  reorderDevices(result.source.index, result.destination.index);
}
```

- [ ] **Step 4: Wrap the segment list**

Find the inner `<div>` that holds the rack rows — it currently looks like:

```tsx
<div
  className="flex flex-col border-y-2 border-rack-rail-bg rounded overflow-hidden bg-rack-rail-bg select-none [&_svg]:select-none [&_svg]:pointer-events-none [-webkit-touch-callout:none]"
  style={{
    paddingTop: RACK_SPACING_PX / 2,
    paddingBottom: RACK_SPACING_PX / 2,
  }}
>
  {segments.map((segment) => { ... })}
</div>
```

Replace it with the following. Note that `deviceIndex` is a `let` variable declared inside the JSX expression (just before the `segments.map` call) — this is the counter that assigns sequential indices to Draggable items only:

```tsx
<DragDropContext onDragEnd={handleDragEnd}>
  <Droppable droppableId="rack">
    {(provided) => (
      <div
        ref={provided.innerRef}
        {...provided.droppableProps}
        className="flex flex-col border-y-2 border-rack-rail-bg rounded overflow-hidden bg-rack-rail-bg select-none [&_svg]:select-none [&_svg]:pointer-events-none [-webkit-touch-callout:none]"
        style={{
          paddingTop: RACK_SPACING_PX / 2,
          paddingBottom: RACK_SPACING_PX / 2,
        }}
      >
        {(() => {
          let deviceIndex = 0;
          return segments.map((segment) => {
            if (segment.type === 'gap') {
              return Array.from({ length: segment.uCount }, (_, i) => {
                const u = segment.startU + i;
                return (
                  <EmptyRow
                    key={`empty-${u}`}
                    u={u}
                    onClick={() => startCreatingDevice(u)}
                  />
                );
              });
            }
            const { slot, device } = segment;
            const index = deviceIndex++;
            return (
              <Draggable key={device.id} draggableId={device.id} index={index}>
                {(provided) => (
                  <div
                    ref={provided.innerRef}
                    {...provided.draggableProps}
                    {...provided.dragHandleProps}
                    data-device-id={device.id}
                  >
                    <RackRow uSize={device.uSize} startU={slot.startU}>
                      <RackDevice
                        device={device}
                        isSelected={selectedDeviceId === device.id}
                        onClick={() => selectDevice(device.id)}
                      />
                    </RackRow>
                  </div>
                )}
              </Draggable>
            );
          });
        })()}
        {provided.placeholder}
      </div>
    )}
  </Droppable>
</DragDropContext>
```

- [ ] **Step 5: Build to verify no TypeScript errors**

```bash
cd rack-manager && npm run build
```

Expected: build succeeds with no errors.

- [ ] **Step 6: Manual test in dev server**

```bash
cd rack-manager && npm run dev
```

Open the app. With at least two devices in the rack:
1. Click and hold on a device row — cursor should change to a grab cursor
2. Drag up or down — the dragged device should lift and float, other rows shift to show drop position
3. Release over a new position — device moves to that position, `startU` values restack from U1
4. Drag and press Escape — device returns to original position, no state change
5. Drag and release outside the rack — device returns to original position, no state change

- [ ] **Step 7: Commit**

```bash
git add rack-manager/src/components/Rack/RackView.tsx
git commit -m "feat: add drag-and-drop reordering to rack devices"
```
