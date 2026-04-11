# Rack Device Reordering Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add drag-and-drop reordering of rack devices using native pointer events, with live preview of displaced devices and automatic gap management.

**Architecture:** Pure placement algorithm (`computePreview`) computes new slot positions given a moved device. A React wrapper manages pointer events with ref-based tracking for smooth DOM mutation. Only `targetU` lives in React state to trigger preview re-renders. No dnd-kit -- native pointer events only.

**Tech Stack:** React 19, TypeScript, Zustand, native Pointer Events API, `createPortal`

**Spec:** `docs/superpowers/specs/2026-04-11-rack-reorder-design.md`
**Bugs to guard against:** `rack-manager/BUGS.md`

---

## File Map

| Action | File | Responsibility |
|--------|------|---------------|
| Modify | `src/lib/rack-preview.ts` | Add `computePreview` pure function |
| Modify | `src/lib/rack-preview.test.ts` | Tests for `computePreview` |
| Modify | `src/store/store.ts` | Add `moveDevice` action |
| Create | `src/components/Rack/RackDragProvider.tsx` | Pointer event handling, drag state, preview computation |
| Modify | `src/components/Rack/RackView.tsx` | Fixed grid layout, render from preview during drag, portal overlay |
| Modify | `src/components/Rack/RackDevice.tsx` | Accept drag-related props (ghost state, data attributes) |
| Modify | `src/components/Rack/RackRail.tsx` | No structural changes, but rail cells must render from fixed 1..totalU |

---

### Task 1: computePreview -- Place in Empty Gap (TDD)

**Files:**
- Modify: `rack-manager/src/lib/rack-preview.ts`
- Modify: `rack-manager/src/lib/rack-preview.test.ts`

- [ ] **Step 1: Write the failing test -- place device in empty gap**

Add a new `describe('computePreview')` block after the existing `describe('buildRackSegments')` block in `rack-preview.test.ts`:

```typescript
describe('computePreview', () => {
  const devices: Record<string, Device> = {
    sw: { id: 'sw', name: 'Switch', productName: '', type: 'network', uSize: 1, system: null },
    srv: { id: 'srv', name: 'Server', productName: '', type: 'system', uSize: 2, system: null },
    ups: { id: 'ups', name: 'UPS', productName: '', type: 'power', uSize: 2, system: null },
  }

  it('places device into an empty gap', () => {
    // sw at U1, gap U2-U3, srv at U4-U5, totalU=5
    const slots: RackSlot[] = [
      { startU: 1, deviceId: 'sw' },
      { startU: 4, deviceId: 'srv' },
    ]
    // Move sw from U1 to U2 (into the gap)
    const result = computePreview(slots, devices, 5, 'sw', 2)
    expect(result).not.toBeNull()
    expect(result).toEqual(
      expect.arrayContaining([
        { startU: 2, deviceId: 'sw' },
        { startU: 4, deviceId: 'srv' },
      ]),
    )
    expect(result).toHaveLength(2)
  })

  it('returns same positions when target equals current', () => {
    const slots: RackSlot[] = [
      { startU: 1, deviceId: 'sw' },
      { startU: 4, deviceId: 'srv' },
    ]
    const result = computePreview(slots, devices, 5, 'sw', 1)
    expect(result).toEqual(slots)
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd rack-manager && npx vitest run src/lib/rack-preview.test.ts`
Expected: FAIL -- `computePreview is not a function` or `not exported`

- [ ] **Step 3: Write minimal implementation**

Add to `rack-preview.ts` after `buildRackSegments`:

```typescript
export function computePreview(
  slots: RackSlot[],
  devices: Record<string, Device>,
  totalU: number,
  movedDeviceId: string,
  targetStartU: number,
): RackSlot[] | null {
  // Remove the moved device, keep others
  const otherSlots = slots.filter((s) => s.deviceId !== movedDeviceId)
  const movedDevice = devices[movedDeviceId]
  if (!movedDevice) return null

  const movedEnd = targetStartU + movedDevice.uSize - 1

  // Bounds check
  if (targetStartU < 1 || movedEnd > totalU) return null

  // Place the moved device
  const newSlots: RackSlot[] = [
    ...otherSlots,
    { startU: targetStartU, deviceId: movedDeviceId },
  ]

  // Sort by startU
  newSlots.sort((a, b) => a.startU - b.startU)

  return newSlots
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `cd rack-manager && npx vitest run src/lib/rack-preview.test.ts`
Expected: All tests PASS

- [ ] **Step 5: Commit**

```bash
git add src/lib/rack-preview.ts src/lib/rack-preview.test.ts
git commit -m "feat: add computePreview -- place device in empty gap"
```

---

### Task 2: computePreview -- Push Down on Overlap

**Files:**
- Modify: `rack-manager/src/lib/rack-preview.ts`
- Modify: `rack-manager/src/lib/rack-preview.test.ts`

- [ ] **Step 1: Write the failing test -- push device down**

Add to the `computePreview` describe block:

```typescript
it('pushes overlapping device down', () => {
  // sw at U1, srv at U2-U3, totalU=5
  const slots: RackSlot[] = [
    { startU: 1, deviceId: 'sw' },
    { startU: 2, deviceId: 'srv' },
  ]
  // Move sw to U2, pushing srv down to U3
  const result = computePreview(slots, devices, 5, 'sw', 2, 'down')
  expect(result).not.toBeNull()
  expect(result).toEqual(
    expect.arrayContaining([
      { startU: 2, deviceId: 'sw' },
      { startU: 3, deviceId: 'srv' },
    ]),
  )
  expect(result).toHaveLength(2)
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd rack-manager && npx vitest run src/lib/rack-preview.test.ts`
Expected: FAIL -- srv still at U2 (no push logic)

- [ ] **Step 3: Add push direction parameter and down-push logic**

Update `computePreview` signature and implementation in `rack-preview.ts`:

```typescript
export function computePreview(
  slots: RackSlot[],
  devices: Record<string, Device>,
  totalU: number,
  movedDeviceId: string,
  targetStartU: number,
  pushDirection: 'up' | 'down' = 'down',
): RackSlot[] | null {
  const otherSlots = slots.filter((s) => s.deviceId !== movedDeviceId)
  const movedDevice = devices[movedDeviceId]
  if (!movedDevice) return null

  const movedEnd = targetStartU + movedDevice.uSize - 1

  // Bounds check
  if (targetStartU < 1 || movedEnd > totalU) return null

  // Build mutable array of positioned slots (excluding moved device)
  const positioned = otherSlots.map((s) => ({ ...s }))

  // Place the moved device
  positioned.push({ startU: targetStartU, deviceId: movedDeviceId })

  // Resolve overlaps by pushing in the specified direction
  if (pushDirection === 'down') {
    // Sort by startU ascending, push overlapping devices downward
    positioned.sort((a, b) => a.startU - b.startU)
    for (let i = 0; i < positioned.length - 1; i++) {
      const current = positioned[i]
      const currentDevice = devices[current.deviceId]
      const currentEnd = current.startU + currentDevice.uSize - 1
      const next = positioned[i + 1]
      if (next.startU <= currentEnd) {
        next.startU = currentEnd + 1
      }
    }
  }

  // Validate all devices fit within rack
  for (const slot of positioned) {
    const dev = devices[slot.deviceId]
    if (slot.startU < 1 || slot.startU + dev.uSize - 1 > totalU) {
      return null
    }
  }

  positioned.sort((a, b) => a.startU - b.startU)
  return positioned
}
```

Update the existing no-overlap tests to pass `'down'` (or rely on the default).

- [ ] **Step 4: Run tests to verify they pass**

Run: `cd rack-manager && npx vitest run src/lib/rack-preview.test.ts`
Expected: All tests PASS

- [ ] **Step 5: Commit**

```bash
git add src/lib/rack-preview.ts src/lib/rack-preview.test.ts
git commit -m "feat: computePreview push-down on overlap"
```

---

### Task 3: computePreview -- Push Up, Cascade, Overflow Rejection

**Files:**
- Modify: `rack-manager/src/lib/rack-preview.ts`
- Modify: `rack-manager/src/lib/rack-preview.test.ts`

- [ ] **Step 1: Write the failing tests**

Add to the `computePreview` describe block:

```typescript
it('pushes overlapping device up', () => {
  // sw at U1, srv at U2-U3, ups at U4-U5, totalU=5
  const slots: RackSlot[] = [
    { startU: 1, deviceId: 'sw' },
    { startU: 2, deviceId: 'srv' },
    { startU: 4, deviceId: 'ups' },
  ]
  // Move ups to U3, pushing srv up to U1 (sw is at U1 so sw gets pushed too? No -- srv is 2U so pushing up: srv goes to U1, but sw is already at U1)
  // Simpler: sw at U3, srv at U4-U5, totalU=7
  const slots2: RackSlot[] = [
    { startU: 3, deviceId: 'sw' },
    { startU: 4, deviceId: 'srv' },
  ]
  // Move srv to U3, pushing sw up to U2
  const result = computePreview(slots2, devices, 7, 'srv', 3, 'up')
  expect(result).not.toBeNull()
  expect(result).toEqual(
    expect.arrayContaining([
      { startU: 2, deviceId: 'sw' },
      { startU: 3, deviceId: 'srv' },
    ]),
  )
  expect(result).toHaveLength(2)
})

it('cascades push through multiple devices', () => {
  // sw at U1, srv at U2-U3, ups at U4-U5, totalU=7
  const slots: RackSlot[] = [
    { startU: 1, deviceId: 'sw' },
    { startU: 2, deviceId: 'srv' },
    { startU: 4, deviceId: 'ups' },
  ]
  // Move ups to U2, push down: srv pushed to U4, but srv was at U2 so it moves to U4. sw stays at U1.
  // Wait, ups is 2U at U2 means it occupies U2-U3. srv at U2-U3 overlaps -> push srv down.
  // srv pushed to U4. But that overlaps nothing (ups moved away from U4). OK.
  const result = computePreview(slots, devices, 7, 'ups', 2, 'down')
  expect(result).not.toBeNull()
  expect(result).toEqual(
    expect.arrayContaining([
      { startU: 1, deviceId: 'sw' },
      { startU: 2, deviceId: 'ups' },
      { startU: 4, deviceId: 'srv' },
    ]),
  )
  expect(result).toHaveLength(3)
})

it('rejects move that would overflow the rack (push down)', () => {
  // sw at U1, srv at U2-U3, ups at U4-U5, totalU=5
  const slots: RackSlot[] = [
    { startU: 1, deviceId: 'sw' },
    { startU: 2, deviceId: 'srv' },
    { startU: 4, deviceId: 'ups' },
  ]
  // Move sw to U4, pushing ups down to U5 -- but ups is 2U so needs U5-U6, totalU=5 -> overflow
  const result = computePreview(slots, devices, 5, 'sw', 4, 'down')
  expect(result).toBeNull()
})

it('rejects move that would overflow the rack (push up)', () => {
  // sw at U1, srv at U2-U3, totalU=3
  const slots: RackSlot[] = [
    { startU: 1, deviceId: 'sw' },
    { startU: 2, deviceId: 'srv' },
  ]
  // Move srv to U1, pushing sw up -- but sw can't go above U1
  const result = computePreview(slots, devices, 3, 'srv', 1, 'up')
  expect(result).toBeNull()
})
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `cd rack-manager && npx vitest run src/lib/rack-preview.test.ts`
Expected: FAIL -- push-up not implemented, cascade may not work

- [ ] **Step 3: Add push-up logic to computePreview**

Replace the push logic in `computePreview`:

```typescript
// Resolve overlaps by pushing in the specified direction
if (pushDirection === 'down') {
  positioned.sort((a, b) => a.startU - b.startU)
  for (let i = 0; i < positioned.length - 1; i++) {
    const current = positioned[i]
    const currentDevice = devices[current.deviceId]
    const currentEnd = current.startU + currentDevice.uSize - 1
    const next = positioned[i + 1]
    if (next.startU <= currentEnd) {
      next.startU = currentEnd + 1
    }
  }
} else {
  // Push up: sort descending by startU, push overlapping devices upward
  positioned.sort((a, b) => b.startU - a.startU)
  for (let i = 0; i < positioned.length - 1; i++) {
    const current = positioned[i]
    const next = positioned[i + 1] // next is above current (lower startU)
    const nextDevice = devices[next.deviceId]
    const nextEnd = next.startU + nextDevice.uSize - 1
    if (nextEnd >= current.startU) {
      next.startU = current.startU - nextDevice.uSize
    }
  }
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `cd rack-manager && npx vitest run src/lib/rack-preview.test.ts`
Expected: All tests PASS

- [ ] **Step 5: Commit**

```bash
git add src/lib/rack-preview.ts src/lib/rack-preview.test.ts
git commit -m "feat: computePreview push-up, cascade, overflow rejection"
```

---

### Task 4: moveDevice Store Action

**Files:**
- Modify: `rack-manager/src/store/store.ts`

- [ ] **Step 1: Add moveDevice to the AppStore interface**

Find the `AppStore` interface in `store.ts` and add after the `compactRack` method:

```typescript
moveDevice: (deviceId: string, targetStartU: number, pushDirection: 'up' | 'down') => boolean
```

- [ ] **Step 2: Implement moveDevice**

Add the implementation after the `compactRack` method body:

```typescript
moveDevice: (deviceId, targetStartU, pushDirection) => {
  const { rack, devices } = get()
  const newSlots = computePreview(rack.slots, devices, rack.totalU, deviceId, targetStartU, pushDirection)
  if (!newSlots) return false
  set((state) => {
    state.rack.slots = newSlots
  })
  get().saveData()
  return true
},
```

Add the import for `computePreview` at the top of `store.ts`:

```typescript
import { computePreview } from '../lib/rack-preview'
```

- [ ] **Step 3: Run build to verify types**

Run: `cd rack-manager && npx tsc --noEmit`
Expected: No type errors

- [ ] **Step 4: Commit**

```bash
git add src/store/store.ts
git commit -m "feat: add moveDevice store action"
```

---

### Task 5: Fixed Grid Layout for RackView

This task restructures RackView to use a fixed-height grid based on `totalU`, which is required before adding drag support. The grid must never grow or shrink.

**Files:**
- Modify: `rack-manager/src/components/Rack/RackView.tsx`
- Modify: `rack-manager/src/components/Rack/RackRail.tsx`

- [ ] **Step 1: Read current RackView.tsx and RackRail.tsx**

Read both files to understand current layout before modifying.

- [ ] **Step 2: Restructure RackView grid to use fixed row template**

The current grid uses `gridTemplateColumns` but rows are implicit (auto-sized by content). Change to a fixed row template where each U is one row:

Replace the segment rendering section (the grid div and its children) with:

```tsx
<div
  style={{
    display: 'grid',
    gridTemplateColumns: `${RAIL_W}fr ${SVG_W}fr ${RAIL_W}fr`,
    gridTemplateRows: `repeat(${rack.totalU}, 1fr)`,
    gap: RACK_SPACING_PX,
  }}
>
  {/* Fixed rail columns: always render 1..totalU */}
  {Array.from({ length: rack.totalU }, (_, i) => {
    const u = i + 1
    return (
      <React.Fragment key={`rail-${u}`}>
        <RailCell uSize={1} startU={u} side="left" style={{ gridRow: u, gridColumn: 1 }} />
        <RailCell uSize={1} startU={u} side="right" style={{ gridRow: u, gridColumn: 3 }} />
      </React.Fragment>
    )
  })}
  {/* Devices placed by grid row from their startU */}
  {segments
    .filter((s): s is Extract<RackSegment, { type: 'device' }> => s.type === 'device')
    .map((seg) => (
      <div
        key={seg.device.id}
        style={{
          gridRow: `${seg.slot.startU} / span ${seg.device.uSize}`,
          gridColumn: 2,
        }}
      >
        <RackDevice
          device={seg.device}
          isSelected={selectedDeviceId === seg.device.id}
          onClick={() => selectDevice(seg.device.id)}
        />
      </div>
    ))}
</div>
```

- [ ] **Step 3: Update RailCell to accept style prop**

In `RackRail.tsx`, update the `RailCell` props to accept an optional `style` prop and pass it to the outer div:

```typescript
interface RailCellProps {
  uSize: number
  startU: number
  side: 'left' | 'right'
  style?: React.CSSProperties
}

export function RailCell({ uSize, startU, side, style }: RailCellProps) {
  // ... existing implementation, but add style to outer div
  return (
    <div className="..." style={style}>
```

Since each rail cell is now always 1U (one per grid row), the existing `uSize` prop will always be `1` from this usage. The aspect ratio and hole rendering still work correctly at `uSize=1`.

- [ ] **Step 4: Remove click-on-gap-to-create interaction**

Remove the gap segment rendering that creates clickable buttons. Gap cells in the grid are simply empty -- the grid rows exist but have no content in column 2.

- [ ] **Step 5: Run dev server and verify visually**

Run: `cd rack-manager && npm run dev`
Expected: Rack renders with all devices at correct positions. Rail U numbers are stable and aligned. No visual regressions. Empty gaps show as blank space between devices.

- [ ] **Step 6: Run build to check types**

Run: `cd rack-manager && npm run build`
Expected: Build succeeds

- [ ] **Step 7: Commit**

```bash
git add src/components/Rack/RackView.tsx src/components/Rack/RackRail.tsx
git commit -m "refactor: fixed grid layout with 1-row-per-U for stable drag support"
```

---

### Task 6: RackDragProvider -- Pointer Event Infrastructure

**Files:**
- Create: `rack-manager/src/components/Rack/RackDragProvider.tsx`
- Modify: `rack-manager/src/components/Rack/RackView.tsx`

- [ ] **Step 1: Create RackDragProvider with pointer event handling**

Create `src/components/Rack/RackDragProvider.tsx`:

```tsx
import { createContext, useCallback, useContext, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { computePreview } from '../../lib/rack-preview'
import type { Device, RackSlot } from '../../types'
import { RACK_SPACING_PX } from './rack-constants'

interface DragState {
  draggedDeviceId: string | null
  targetU: number | null
  previewSlots: RackSlot[] | null
  overlayStyle: { top: number; left: number; width: number; height: number } | null
}

interface DragContextValue extends DragState {
  onPointerDownDevice: (e: React.PointerEvent, deviceId: string) => void
}

const DragContext = createContext<DragContextValue>({
  draggedDeviceId: null,
  targetU: null,
  previewSlots: null,
  overlayStyle: null,
  onPointerDownDevice: () => {},
})

export function useDragContext() {
  return useContext(DragContext)
}

const DRAG_THRESHOLD = 5

interface Props {
  children: ReactNode
  slots: RackSlot[]
  devices: Record<string, Device>
  totalU: number
  rackGridRef: React.RefObject<HTMLDivElement | null>
  onDrop: (deviceId: string, targetStartU: number, pushDirection: 'up' | 'down') => boolean
}

export function RackDragProvider({ children, slots, devices, totalU, rackGridRef, onDrop }: Props) {
  const [dragState, setDragState] = useState<DragState>({
    draggedDeviceId: null,
    targetU: null,
    previewSlots: null,
    overlayStyle: null,
  })

  // Refs for pointer tracking (no re-renders per frame)
  const isDraggingRef = useRef(false)
  const startPointerRef = useRef({ x: 0, y: 0 })
  const grabOffsetRef = useRef({ x: 0, y: 0 })
  const deviceIdRef = useRef<string | null>(null)
  const originalStartURef = useRef(0)
  const targetURef = useRef(0)
  const deviceRectRef = useRef<DOMRect | null>(null)
  const overlayElRef = useRef<HTMLDivElement | null>(null)

  const computeTargetU = useCallback(
    (pointerY: number): { targetU: number; pushDirection: 'up' | 'down' } => {
      const grid = rackGridRef.current
      if (!grid) return { targetU: originalStartURef.current, pushDirection: 'down' }

      const gridRect = grid.getBoundingClientRect()
      const gridContentHeight = gridRect.height
      const pixelsPerU = gridContentHeight / totalU
      const relativeY = pointerY - gridRect.top - grabOffsetRef.current.y

      // Compute which U the top of the device would be at
      const rawU = relativeY / pixelsPerU + 1
      const deviceId = deviceIdRef.current!
      const device = devices[deviceId]
      const clampedU = Math.max(1, Math.min(totalU - device.uSize + 1, Math.round(rawU)))

      // Determine push direction based on whether we're moving up or down from original
      const pushDirection = clampedU >= originalStartURef.current ? 'down' : 'up'

      return { targetU: clampedU, pushDirection }
    },
    [devices, totalU, rackGridRef],
  )

  const handlePointerMove = useCallback(
    (e: PointerEvent) => {
      const dx = e.clientX - startPointerRef.current.x
      const dy = e.clientY - startPointerRef.current.y

      if (!isDraggingRef.current) {
        // Check threshold
        if (Math.sqrt(dx * dx + dy * dy) < DRAG_THRESHOLD) return

        isDraggingRef.current = true
        document.body.style.cursor = 'grabbing'

        const rect = deviceRectRef.current!
        setDragState((prev) => ({
          ...prev,
          draggedDeviceId: deviceIdRef.current,
          targetU: originalStartURef.current,
          previewSlots: null,
          overlayStyle: { top: rect.top, left: rect.left, width: rect.width, height: rect.height },
        }))
      }

      // Update overlay position via direct DOM mutation (no React state)
      if (overlayElRef.current && deviceRectRef.current) {
        const rect = deviceRectRef.current
        overlayElRef.current.style.top = `${e.clientY - grabOffsetRef.current.y}px`
        overlayElRef.current.style.left = `${rect.left}px`
      }

      // Compute target U and preview
      const { targetU, pushDirection } = computeTargetU(e.clientY)
      if (targetU !== targetURef.current) {
        targetURef.current = targetU
        const preview = computePreview(
          slots,
          devices,
          totalU,
          deviceIdRef.current!,
          targetU,
          pushDirection,
        )
        // Only update if valid; keep last valid preview if invalid
        if (preview) {
          setDragState((prev) => ({
            ...prev,
            targetU,
            previewSlots: preview,
          }))
        }
      }
    },
    [slots, devices, totalU, computeTargetU],
  )

  const handlePointerUp = useCallback(() => {
    document.removeEventListener('pointermove', handlePointerMove)
    document.removeEventListener('pointerup', handlePointerUp)
    document.removeEventListener('keydown', handleKeyDown)
    document.body.style.cursor = ''

    if (isDraggingRef.current && deviceIdRef.current) {
      const pushDir = targetURef.current >= originalStartURef.current ? 'down' : 'up'
      onDrop(deviceIdRef.current, targetURef.current, pushDir)
    }

    isDraggingRef.current = false
    deviceIdRef.current = null
    setDragState({
      draggedDeviceId: null,
      targetU: null,
      previewSlots: null,
      overlayStyle: null,
    })
  }, [handlePointerMove, onDrop])

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        document.removeEventListener('pointermove', handlePointerMove)
        document.removeEventListener('pointerup', handlePointerUp)
        document.removeEventListener('keydown', handleKeyDown)
        document.body.style.cursor = ''

        isDraggingRef.current = false
        deviceIdRef.current = null
        setDragState({
          draggedDeviceId: null,
          targetU: null,
          previewSlots: null,
          overlayStyle: null,
        })
      }
    },
    [handlePointerMove, handlePointerUp],
  )

  const onPointerDownDevice = useCallback(
    (e: React.PointerEvent, deviceId: string) => {
      e.preventDefault()
      const el = (e.currentTarget as HTMLElement)
      const rect = el.getBoundingClientRect()

      deviceIdRef.current = deviceId
      deviceRectRef.current = rect
      startPointerRef.current = { x: e.clientX, y: e.clientY }
      grabOffsetRef.current = { x: e.clientX - rect.left, y: e.clientY - rect.top }
      isDraggingRef.current = false

      // Find this device's current startU
      const slot = slots.find((s) => s.deviceId === deviceId)
      if (!slot) return
      originalStartURef.current = slot.startU
      targetURef.current = slot.startU

      document.addEventListener('pointermove', handlePointerMove)
      document.addEventListener('pointerup', handlePointerUp)
      document.addEventListener('keydown', handleKeyDown)
    },
    [slots, handlePointerMove, handlePointerUp, handleKeyDown],
  )

  const contextValue: DragContextValue = {
    ...dragState,
    onPointerDownDevice,
  }

  return <DragContext.Provider value={contextValue}>{children}</DragContext.Provider>
}
```

- [ ] **Step 2: Export the overlay ref setter**

Add a ref callback export so RackView can attach the overlay element. Add to the context:

```typescript
interface DragContextValue extends DragState {
  onPointerDownDevice: (e: React.PointerEvent, deviceId: string) => void
  setOverlayEl: (el: HTMLDivElement | null) => void
}
```

And in the provider:

```typescript
const setOverlayEl = useCallback((el: HTMLDivElement | null) => {
  overlayElRef.current = el
}, [])
```

- [ ] **Step 3: Run build to check types**

Run: `cd rack-manager && npx tsc --noEmit`
Expected: No type errors

- [ ] **Step 4: Commit**

```bash
git add src/components/Rack/RackDragProvider.tsx
git commit -m "feat: add RackDragProvider with native pointer event drag handling"
```

---

### Task 7: Wire Up Drag in RackView

**Files:**
- Modify: `rack-manager/src/components/Rack/RackView.tsx`
- Modify: `rack-manager/src/components/Rack/RackDevice.tsx`

- [ ] **Step 1: Read current RackView.tsx and RackDevice.tsx**

Read both files to understand current state after Task 5 changes.

- [ ] **Step 2: Wrap RackView grid in RackDragProvider**

In `RackView.tsx`, import and wrap the grid:

```tsx
import { RackDragProvider, useDragContext } from './RackDragProvider'
import { useStore } from '../../store/store'
import { createPortal } from 'react-dom'
```

Add a ref to the grid div:

```tsx
const rackGridRef = useRef<HTMLDivElement>(null)
```

Get `moveDevice` from store:

```tsx
const moveDevice = useStore((s) => s.moveDevice)
```

Wrap the grid div in `RackDragProvider`:

```tsx
<RackDragProvider
  slots={rack.slots}
  devices={devices}
  totalU={rack.totalU}
  rackGridRef={rackGridRef}
  onDrop={(deviceId, targetU, dir) => moveDevice(deviceId, targetU, dir)}
>
  <RackGridContent rackGridRef={rackGridRef} />
</RackDragProvider>
```

Extract the grid rendering into a `RackGridContent` component (same file) so it can use `useDragContext()`:

```tsx
function RackGridContent({ rackGridRef }: { rackGridRef: React.RefObject<HTMLDivElement | null> }) {
  const { rack, devices, selectedDeviceId } = useStore((s) => ({
    rack: s.rack,
    devices: s.devices,
    selectedDeviceId: s.selectedDeviceId,
  }))
  const selectDevice = useStore((s) => s.selectDevice)
  const { draggedDeviceId, previewSlots, overlayStyle, onPointerDownDevice, setOverlayEl } = useDragContext()

  // Use preview slots during drag, otherwise use real segments
  const displaySlots = draggedDeviceId && previewSlots ? previewSlots : rack.slots
  const segments = buildRackSegments(displaySlots, devices, rack.totalU)

  return (
    <>
      <div
        ref={rackGridRef}
        style={{
          display: 'grid',
          gridTemplateColumns: `${RAIL_W}fr ${SVG_W}fr ${RAIL_W}fr`,
          gridTemplateRows: `repeat(${rack.totalU}, 1fr)`,
          gap: RACK_SPACING_PX,
          overflow: draggedDeviceId ? 'visible' : 'hidden',
        }}
        className="rounded-lg bg-rack-rail-bg"
      >
        {/* Fixed rails */}
        {Array.from({ length: rack.totalU }, (_, i) => {
          const u = i + 1
          return (
            <React.Fragment key={`rail-${u}`}>
              <RailCell uSize={1} startU={u} side="left" style={{ gridRow: u, gridColumn: 1 }} />
              <RailCell uSize={1} startU={u} side="right" style={{ gridRow: u, gridColumn: 3 }} />
            </React.Fragment>
          )
        })}
        {/* Devices */}
        {segments
          .filter((s): s is Extract<RackSegment, { type: 'device' }> => s.type === 'device')
          .map((seg) => {
            const isBeingDragged = seg.device.id === draggedDeviceId
            return (
              <div
                key={seg.device.id}
                style={{
                  gridRow: `${seg.slot.startU} / span ${seg.device.uSize}`,
                  gridColumn: 2,
                  opacity: isBeingDragged ? 0.4 : 1,
                  pointerEvents: isBeingDragged ? 'none' : 'auto',
                }}
                onPointerDown={(e) => onPointerDownDevice(e, seg.device.id)}
              >
                <RackDevice
                  device={seg.device}
                  isSelected={selectedDeviceId === seg.device.id}
                  onClick={() => !draggedDeviceId && selectDevice(seg.device.id)}
                />
              </div>
            )
          })}
      </div>

      {/* Drag overlay -- portal to body */}
      {draggedDeviceId && overlayStyle && createPortal(
        <div
          ref={setOverlayEl}
          style={{
            position: 'fixed',
            top: overlayStyle.top,
            left: overlayStyle.left,
            width: overlayStyle.width,
            height: overlayStyle.height,
            zIndex: 9999,
            pointerEvents: 'none',
            cursor: 'grabbing',
          }}
        >
          <RackDevice
            device={devices[draggedDeviceId]}
            isSelected={false}
            onClick={() => {}}
          />
        </div>,
        document.body,
      )}
    </>
  )
}
```

- [ ] **Step 3: Update RackDevice to show grab cursor**

In `RackDevice.tsx`, add `cursor: 'grab'` to the outer div style:

```tsx
<div
  className={/* existing classes */}
  style={{ cursor: 'grab' }}
  aria-label={/* existing */}
>
```

- [ ] **Step 4: Run dev server and test drag interaction**

Run: `cd rack-manager && npm run dev`
Expected:
- Click and hold a device, move 5px+ -- drag overlay appears, follows mouse exactly at grab point
- Other devices reflow to preview positions in real-time
- Dragged device shows as 40% opacity ghost at its grid position
- Release to drop -- device moves to new position
- Press Escape during drag -- device returns to original position
- Click without dragging -- device selects normally

- [ ] **Step 5: Run build to check types**

Run: `cd rack-manager && npm run build`
Expected: Build succeeds

- [ ] **Step 6: Commit**

```bash
git add src/components/Rack/RackView.tsx src/components/Rack/RackDevice.tsx
git commit -m "feat: wire up drag-and-drop reordering in RackView"
```

---

### Task 8: Push Direction from Overlap Zone

The current implementation uses a simple "above/below original position" heuristic for push direction. Per the spec, push direction should be determined by which half of the blocking device the pointer overlaps.

**Files:**
- Modify: `rack-manager/src/components/Rack/RackDragProvider.tsx`

- [ ] **Step 1: Read RackDragProvider.tsx**

Read the file to see current `computeTargetU` implementation.

- [ ] **Step 2: Update push direction logic**

In `computeTargetU`, after computing `clampedU`, determine push direction from the blocking device's center:

```typescript
const computeTargetU = useCallback(
  (pointerY: number): { targetU: number; pushDirection: 'up' | 'down' } => {
    const grid = rackGridRef.current
    if (!grid) return { targetU: originalStartURef.current, pushDirection: 'down' }

    const gridRect = grid.getBoundingClientRect()
    const pixelsPerU = gridRect.height / totalU
    const relativeY = pointerY - gridRect.top - grabOffsetRef.current.y

    const deviceId = deviceIdRef.current!
    const device = devices[deviceId]
    const rawU = relativeY / pixelsPerU + 1
    const clampedU = Math.max(1, Math.min(totalU - device.uSize + 1, Math.round(rawU)))

    // Find which device (if any) the pointer is over, using current preview or original slots
    const currentSlots = slots.filter((s) => s.deviceId !== deviceId)
    const pointerU = (pointerY - gridRect.top) / pixelsPerU + 1

    let pushDirection: 'up' | 'down' = 'down'
    for (const slot of currentSlots) {
      const dev = devices[slot.deviceId]
      const slotEnd = slot.startU + dev.uSize
      if (pointerU >= slot.startU && pointerU < slotEnd) {
        // Pointer is over this device -- check which half
        const center = slot.startU + dev.uSize / 2
        pushDirection = pointerU < center ? 'down' : 'up'
        break
      }
    }

    return { targetU: clampedU, pushDirection }
  },
  [devices, totalU, rackGridRef, slots],
)
```

- [ ] **Step 3: Run dev server and test**

Run: `cd rack-manager && npm run dev`
Expected: Drag a small device over the top half of a large device -- the large device pushes down. Drag over the bottom half -- it pushes up.

- [ ] **Step 4: Commit**

```bash
git add src/components/Rack/RackDragProvider.tsx
git commit -m "feat: push direction based on overlap zone (top/bottom half)"
```

---

### Task 9: Edge Cases and Polish

**Files:**
- Modify: `rack-manager/src/components/Rack/RackDragProvider.tsx`
- Modify: `rack-manager/src/components/Rack/RackView.tsx`

- [ ] **Step 1: Handle drop outside rack (cancel)**

In `handlePointerUp` (from Task 6), change the callback to accept the `PointerEvent` parameter and add a bounds check. Update the signature from `() =>` to `(e: PointerEvent) =>` and replace the drop logic:

```typescript
// Replace the drop condition in handlePointerUp:
if (isDraggingRef.current && deviceIdRef.current) {
  const grid = rackGridRef.current
  const rect = grid?.getBoundingClientRect()
  const isInsideRack = rect &&
    e.clientX >= rect.left && e.clientX <= rect.right &&
    e.clientY >= rect.top && e.clientY <= rect.bottom

  if (isInsideRack && targetURef.current !== originalStartURef.current) {
    const pushDir = targetURef.current >= originalStartURef.current ? 'down' : 'up'
    onDrop(deviceIdRef.current, targetURef.current, pushDir)
  }
}
```
```

- [ ] **Step 2: Prevent text selection during drag**

Add to drag start (when threshold is crossed):

```typescript
document.body.style.userSelect = 'none'
```

And to cleanup (pointerup/escape):

```typescript
document.body.style.userSelect = ''
```

- [ ] **Step 3: Ensure click-to-select still works**

In the device wrapper's `onPointerDown`, the click handler on `RackDevice` should fire on `pointerup` only if no drag occurred. The current implementation already handles this via the distance threshold -- if under 5px movement, `isDraggingRef` stays `false` and the click event fires naturally. Verify this works by testing:

Run: `cd rack-manager && npm run dev`
Expected: Click a device without moving -- detail sheet opens. Drag a device -- no selection change.

- [ ] **Step 4: Run full test suite**

Run: `cd rack-manager && npm run test`
Expected: All tests pass

- [ ] **Step 5: Run build**

Run: `cd rack-manager && npm run build`
Expected: Build succeeds

- [ ] **Step 6: Commit**

```bash
git add src/components/Rack/RackDragProvider.tsx src/components/Rack/RackView.tsx
git commit -m "feat: handle drop-outside-cancel, text selection prevention, click-to-select"
```

---

### Task 10: Update BUGS.md

**Files:**
- Modify: `rack-manager/BUGS.md`

- [ ] **Step 1: Add entry for the new drag-and-drop implementation**

Append to `BUGS.md`:

```markdown
### Drag and drop rebuilt with native pointer events

- **Problem:** Previous dnd-kit-based drag-and-drop had cascading bugs (overlay jumps, render loops, layout feedback oscillation) and was removed.
- **Fix:** Rebuilt using native pointer events. Dragged device follows pointer via direct DOM mutation (no React state per frame). Preview layout computed by pure `computePreview` function. Only `targetU` triggers React re-renders. Grid uses fixed `repeat(totalU, 1fr)` rows so rack height never changes. Rails render from fixed 1..totalU sequence.
- **Key files:** `RackDragProvider.tsx` (pointer events, drag state), `RackView.tsx` (fixed grid, preview rendering, portal overlay), `rack-preview.ts` (computePreview algorithm), `store.ts` (moveDevice action)
```

- [ ] **Step 2: Commit**

```bash
git add rack-manager/BUGS.md
git commit -m "docs: add BUGS.md entry for rebuilt drag-and-drop"
```
