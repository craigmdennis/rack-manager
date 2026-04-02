# Rack CSS Rail Refactor

**Date:** 2026-04-02
**Status:** Approved

## Problem

SVG `RackRailSegment` components are embedded inside each rack row. When drag and drop is added, dragging a row carries its rail SVGs with it, breaking the visual continuity of the rails and introducing SVG-specific pointer event and measurement issues.

## Goal

Separate the rack rails from the row content so that rails are not part of any draggable item. Replace SVG rails with CSS-only rail cells that maintain accurate U label alignment.

## Design

### Layout structure

The outer rack container changes from a `flex flex-col` of row wrappers to a single CSS `display: grid` with three columns:

```
gridTemplateColumns: `${RAIL_W}fr ${SVG_W}fr ${RAIL_W}fr`
```

Each segment (device or empty slot) contributes three sibling grid cells via `React.Fragment`. CSS grid auto-placement packs them into an implicit row, enforcing height alignment automatically.

```
[RailCell left] [ContentCell] [RailCell right]   ← device segment
[RailCell left] [ContentCell] [RailCell right]   ← empty slot
[RailCell left] [ContentCell] [RailCell right]   ← empty slot
...
```

The `RackRow` and `EmptyRow` wrapper components are deleted. Their content is moved directly into the content cell `div`.

### RailCell component (CSS, replaces RackRailSegment SVG)

Props: `uSize: number`, `startU: number`, `side: 'left' | 'right'`

- Background: `bg-rack-rail-bg`
- Top/bottom padding: `RACK_SPACING_PX / 2` (same as adjacent content cell, so U subdivisions span exactly the device SVG area)
- `flex flex-col` with `uSize` equal `flex-1` children
- Each child (one per U slot) renders:
  - Top separator: 1px line, `rgba(255,255,255,0.2)`
  - 3 square holes: `div`s with `bg-rack-hole-fill`, `HOLE_SIZE` px square, `rounded-[0.5px]`, positioned to the inner edge
  - U number: `{startU + i}`, `text-[8px]`, `text-white/45`, vertically centered

### Alignment guarantee

Because each `RailCell` and its adjacent `ContentCell` share the same implicit CSS grid row, heights are matched by the grid engine. The `flex-1` U subdivisions within `RailCell` divide the matched height equally—correct because device SVGs also allocate equal height per U (`uSize * U_H` viewBox split evenly).

The `paddingTop`/`paddingBottom` on `RailCell` mirrors the content cell padding, so U subdivisions align to the device SVG area rather than the full grid row height.

### DnD readiness

Rail cells carry `pointer-events-none`. When DnD is added, only the content cell (column 2) needs to be made draggable. Rail cells are visually adjacent but DOM-independent—applying `transform: translateY()` to a content cell does not affect its sibling rail cells.

## Files changed

| File | Change |
|------|--------|
| `rack-manager/src/components/Rack/RackRail.tsx` | Delete `RackRailSegment` SVG. Add CSS `RailCell` component. |
| `rack-manager/src/components/Rack/RackView.tsx` | Delete `RackRow` and `EmptyRow`. Change outer rack div to CSS grid. Render segments as `React.Fragment` with 3 sibling cells. |
| `rack-manager/src/components/Rack/rack-constants.ts` | No changes. `RAIL_W` and `SVG_W` still drive grid proportions. `CELL_H`/`U_GAP` become unused by rails but are left in place. |
