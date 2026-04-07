# Rack CSS Rail Refactor Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace per-row SVG rack rails with CSS-only rail cells inside a flat CSS grid, removing SVGs from every draggable row.

**Architecture:** The outer rack container changes from a `flex flex-col` of row-wrapper divs to a `display: grid` with three columns (`RAIL_W fr`, `SVG_W fr`, `RAIL_W fr`). Each rack segment (device or empty slot) contributes three sibling grid cells via `React.Fragment`: a left rail cell, a content cell, and a right rail cell. CSS grid auto-placement enforces height alignment. Rail cells are CSS-only `div`s with flex-based U subdivisions — no SVG.

**Tech Stack:** React, TypeScript, Tailwind CSS v4

---

### Task 1: Replace RackRail.tsx with CSS RailCell

**Files:**
- Modify: `rack-manager/src/components/Rack/RackRail.tsx`

No tests for visual components — verify manually in the browser after Task 2.

- [ ] **Step 1: Rewrite RackRail.tsx**

Replace the entire file content with:

```tsx
import { RAIL_W, RACK_SPACING_PX } from './rack-constants';

const HOLE_SIZE = 4;

interface Props {
  uSize: number;
  startU: number;
  side: 'left' | 'right';
}

export function RailCell({ uSize, startU, side }: Props) {
  const isLeft = side === 'left';
  // X centers as % of RAIL_W (28), mirroring original SVG coordinate math.
  // Text: left rail x=9, right rail x=19 (both textAnchor="middle" in SVG).
  // Holes: left rail rect x=20 → center x=22, right rail rect x=4 → center x=6.
  const textCenterPct = isLeft
    ? `${(9 / RAIL_W) * 100}%`
    : `${((RAIL_W - 9) / RAIL_W) * 100}%`;
  const holeCenterPct = isLeft
    ? `${(22 / RAIL_W) * 100}%`
    : `${(6 / RAIL_W) * 100}%`;

  return (
    <div
      className="flex flex-col bg-rack-rail-bg"
      style={{ paddingTop: RACK_SPACING_PX / 2, paddingBottom: RACK_SPACING_PX / 2 }}
      aria-hidden="true"
    >
      {Array.from({ length: uSize }, (_, i) => (
        <div key={i} className="flex-1 relative border-t border-white/20">
          {/* U number */}
          <span
            className="absolute text-[8px] leading-none font-semibold select-none pointer-events-none"
            style={{
              color: 'rgba(255,255,255,0.45)',
              top: '50%',
              left: textCenterPct,
              transform: 'translate(-50%, -50%)',
            }}
          >
            {startU + i}
          </span>
          {/* 3 square holes at 25%, 50%, 75% of U height */}
          {[25, 50, 75].map((topPct) => (
            <div
              key={topPct}
              className="absolute bg-rack-hole-fill rounded-[0.5px] pointer-events-none"
              style={{
                width: HOLE_SIZE,
                height: HOLE_SIZE,
                top: `${topPct}%`,
                left: holeCenterPct,
                transform: 'translate(-50%, -50%)',
              }}
            />
          ))}
        </div>
      ))}
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
cd rack-manager
git add src/components/Rack/RackRail.tsx
git commit -m "refactor: replace SVG RackRailSegment with CSS RailCell"
```

---

### Task 2: Update RackView to flat CSS grid

**Files:**
- Modify: `rack-manager/src/components/Rack/RackView.tsx`

- [ ] **Step 1: Update imports**

In `RackView.tsx`, change:

```tsx
import { RackRailSegment } from './RackRail';
import { RAIL_W, SVG_W, U_H, RACK_SPACING_PX } from './rack-constants';
```

to:

```tsx
import { RailCell } from './RackRail';
import { RAIL_W, SVG_W, U_H, RACK_SPACING_PX } from './rack-constants';
```

Also add `React` to the React import so `React.Fragment` is available:

```tsx
import React, { useState } from 'react';
```

- [ ] **Step 2: Delete RackRow and EmptyRow**

Remove the entire `RackRow` function (lines 9–38) and the entire `EmptyRow` function (lines 40–66).

- [ ] **Step 3: Change the rack container from flex to grid**

Find this div inside `RackView` (inside the outer scrollable container):

```tsx
<div
  className="flex flex-col border-y-2 border-rack-rail-bg rounded overflow-hidden bg-rack-rail-bg select-none [&_svg]:select-none [&_svg]:pointer-events-none [-webkit-touch-callout:none]"
  style={{
    paddingTop: RACK_SPACING_PX / 2,
    paddingBottom: RACK_SPACING_PX / 2,
  }}
>
```

Replace with:

```tsx
<div
  className="grid border-y-2 border-rack-rail-bg rounded overflow-hidden bg-rack-rail-bg select-none [&_svg]:select-none [&_svg]:pointer-events-none [-webkit-touch-callout:none]"
  style={{
    paddingTop: RACK_SPACING_PX / 2,
    paddingBottom: RACK_SPACING_PX / 2,
    gridTemplateColumns: `${RAIL_W}fr ${SVG_W}fr ${RAIL_W}fr`,
  }}
>
```

- [ ] **Step 4: Replace segment rendering with flat React.Fragment triples**

Find the entire `{segments.map(...)}` block inside that container and replace it with:

```tsx
{segments.map((segment) => {
  if (segment.type === 'gap') {
    return Array.from({ length: segment.uCount }, (_, i) => {
      const u = segment.startU + i;
      return (
        <React.Fragment key={`empty-${u}`}>
          <RailCell uSize={1} startU={u} side="left" />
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
              onClick={() => startCreatingDevice(u)}
              aria-label={`Empty U${u} - click to add device`}
            />
          </div>
          <RailCell uSize={1} startU={u} side="right" />
        </React.Fragment>
      );
    });
  }
  const { slot, device } = segment;
  return (
    <React.Fragment key={device.id}>
      <RailCell uSize={device.uSize} startU={slot.startU} side="left" />
      <div
        className="bg-rack-bg"
        data-device-id={device.id}
        style={{
          paddingLeft: RACK_SPACING_PX,
          paddingRight: RACK_SPACING_PX,
          paddingTop: RACK_SPACING_PX / 2,
          paddingBottom: RACK_SPACING_PX / 2,
        }}
      >
        <RackDevice
          device={device}
          isSelected={selectedDeviceId === device.id}
          onClick={() => selectDevice(device.id)}
        />
      </div>
      <RailCell uSize={device.uSize} startU={slot.startU} side="right" />
    </React.Fragment>
  );
})}
```

- [ ] **Step 5: Start the dev server and verify visually**

```bash
npm run dev
```

Check:
- Rails appear on both sides of all devices and empty slots
- U numbers align with their corresponding device rows
- No visible gaps or misalignment between segments
- Clicking an empty slot opens the add-device dialog
- Clicking a device selects it (blue outline, sidebar opens)
- Rack resizes correctly when U size is changed

- [ ] **Step 6: Commit**

```bash
git add src/components/Rack/RackView.tsx
git commit -m "refactor: restructure rack to flat CSS grid, remove per-row SVG rails"
```

---

### Task 3: Append to BUGS.md

**Files:**
- Modify: `rack-manager/BUGS.md`

- [ ] **Step 1: Append bug entry**

Add to the end of `rack-manager/BUGS.md`:

```markdown
### SVG rails inside rows interfere with drag and drop

- **Problem:** `RackRailSegment` SVGs were embedded in each row div. When DnD applies `transform: translateY()` to a row, the SVG rail segments move with the row, breaking visual rail continuity and creating SVG-specific pointer-event issues.
- **Fix:** Replaced SVG `RackRailSegment` with CSS `RailCell`. Changed the outer rack container from `flex flex-col` of row wrappers to a `display: grid` with three columns (`RAIL_W fr`, `SVG_W fr`, `RAIL_W fr`). Each segment renders three sibling grid cells via `React.Fragment` — left rail, content, right rail. CSS grid enforces height alignment; rail cells are `pointer-events-none` and independent of any future draggable content cell.
- **Key files:** `RackRail.tsx` (RailCell), `RackView.tsx` (grid container, React.Fragment segments)
```

- [ ] **Step 2: Commit**

```bash
git add ../rack-manager/BUGS.md
git commit -m "docs: log SVG-in-row DnD interference fix to BUGS.md"
```
