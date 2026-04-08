# Components Page Kanban Redesign

## Overview

Replace the current type-grouped grid on the Components page with a kanban board. Each column represents a system, ordered by rack position (top-to-bottom mapped left-to-right). An "Unassigned" column sits at the far right. Components are draggable between columns to reassign them.

## Data Model Changes

### `systemIds` -> `systemId`

- `Component.systemIds: string[]` becomes `Component.systemId: string | null`
- `null` means unassigned
- All store actions referencing `systemIds` updated accordingly (`assignComponent`, `unassignComponent`, etc.)
- Migration function in `migrateData()` converts existing `systemIds` arrays: takes the first entry, or `null` if empty

### `owned` field

- `owned: boolean` stays on the Component type
- Used purely for cost calculations (unpurchased totals)
- No longer surfaced as a filter or visual indicator on cards

## Layout

### Global Bar

Sits above the kanban, spans full width:

- **Total cost:** sum of all component prices across all systems
- **Unpurchased cost:** sum of prices where `owned === false` across all systems

### Kanban Board

- Horizontally scrollable container
- Fixed column width ~240px
- Columns overflow horizontally when they exceed viewport width

### Column Order

1. Systems ordered by rack position (top-to-bottom in rack = left-to-right in kanban)
2. "Unassigned" column last

### Column Structure

**Header:**
- System name
- Status badge (active/planning/retired)
- Component count
- Total cost (sum of all component prices in column)
- Unpurchased cost (sum of prices where `owned === false` in column)

**Body:**
- Vertically scrollable list of component cards
- Grouped by component type (CPU, GPU, RAM, etc.)
- Type headers: `text-[10px] uppercase tracking-widest` style
- Types ordered alphabetically; components alphabetical within type
- Empty type groups hidden

**Footer:**
- "+ Add Component" button
- Pre-assigns new component to that column's system
- Unassigned column's button leaves `systemId` as `null`

## Component Cards

Same as current design minus the ownership dot:

- Component type icon (14x14px)
- Component name
- Type label (uppercase, small)
- Price in SEK (if set)
- Duplicate button on hover

Click opens the ComponentDetailSheet.

## Drag and Drop

Using `dnd-kit` (already a project dependency):

- Each column is a droppable zone (`SortableContext`)
- Each card is a draggable item (`useSortable`)
- Dragging between columns updates `component.systemId`
- Dragging to Unassigned sets `systemId` to `null`

**No within-column reordering** -- cards auto-sort by type group then alphabetically.

**Visual feedback:**
- Dragged card: slight scale-up + shadow
- Target column: subtle accent-color border highlight
- Placeholder indicator for drop position

## Detail Sheet Changes

- "Assign to System" dropdown + unassign flow replaced by a single-select "System" field
- Selecting a system sets `systemId`; selecting nothing sets `null` (unassigned)
- "Owned" checkbox stays for cost tracking purposes

## Removals

- Ownership filter UI (All/Owned/Not Owned radio buttons)
- Ownership status dot on component cards
- Type-grouped grid layout (fully replaced by kanban)
- `systemIds` array on Component type (replaced by `systemId`)
