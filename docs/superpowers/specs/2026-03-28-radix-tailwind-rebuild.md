# Rack Manager — Radix + Tailwind Rebuild

## Overview

Full rebuild of the rack manager UI from hand-rolled CSS to Radix UI primitives + Tailwind CSS. Mobile-first layout with exactly one scroll container per view. All existing business logic (store, SVG templates, dnd-kit, data persistence) preserved.

## Stack

- React 19 + Vite + TypeScript (existing)
- Tailwind CSS v4 (replaces all custom CSS)
- Radix UI Primitives (unstyled, accessible components)
- dnd-kit (existing, unchanged)
- Zustand (existing, unchanged)

## Radix Primitives

| Primitive | Usage |
|-----------|-------|
| `ScrollArea` | All scrollable regions — rack view, games grid, detail panel content |
| `Dialog` | Add device modal, game form modal |
| `Dialog` (as sheet) | Detail panel — right slide-in on desktop, bottom sheet on mobile |
| `Tabs` | Rack/Games view switching |
| `DropdownMenu` | Game assignment selector in system tab |
| `Select` | Form dropdowns (device type, game status) |
| `Toggle` | Theme switch |

## Layout

### Mobile (< 768px)

```
┌─────────────────────┐
│  [Rack] [Games]  ☀  │  ← Fixed top bar with Radix Tabs + theme toggle
├─────────────────────┤
│                     │
│   Active view       │  ← Single Radix ScrollArea, fills remaining height
│   (rack OR games)   │
│                     │
└─────────────────────┘
        ↑
  Bottom sheet (Radix Dialog) slides up when device tapped
```

- No bottom nav bar — tabs move to top bar
- Each view is a single ScrollArea, no nesting
- Detail sheet is a Radix Dialog positioned as bottom sheet via Tailwind classes
- No `overflow` properties set manually anywhere — ScrollArea handles it

### Desktop (≥ 768px)

```
┌──────────────────────────────────────────┐
│  Rack Manager  25U  [Rack] [Games]    ☀  │  ← Nav bar
├──────────────────────────┬───────────────┤
│                          │               │
│   Active view            │  Slide-in     │
│   (rack OR games)        │  detail panel │
│                          │               │
└──────────────────────────┴───────────────┘
```

- Main view takes remaining width
- Detail panel slides in from right (Radix Dialog with custom positioning via Tailwind)
- Same Dialog component adapts between bottom sheet (mobile) and side panel (desktop) using Tailwind responsive classes

### Scroll Rule

Each view has exactly ONE ScrollArea at its root. No component may introduce its own scroll container. Content flows naturally within the single ScrollArea.

## Views

### Rack View

- U-number column (left) + rack frame (center) with SVG rails + device slots
- Devices rendered as SVG via existing template system
- Drag-and-drop reordering via existing dnd-kit setup (sensors, handlers, overlay)
- Auto-scroll during drag (existing logic, targets the ScrollArea viewport)
- "+ Add Device" button at bottom opens Radix Dialog modal
- Tapping a device opens the detail sheet/panel
- Rack vertically centered when content is shorter than viewport (existing flexbox trick with before/after pseudo-elements, converted to Tailwind)

### Games View

- Header row: game count label + "+ Add Game" button
- Responsive grid of GameCard components
- Cards show cover art (or gradient fallback), title, status badge
- Tapping a card opens GameForm in a Radix Dialog modal

### Detail Panel (Sheet)

- Opens when a device is selected
- Mobile: Radix Dialog as bottom sheet (slides up, backdrop, close on drag/tap outside)
- Desktop: Radix Dialog as right-side panel (slides in, no backdrop, close button)
- Content: Radix Tabs for System / Budget sub-tabs
- System tab: device header, aggregated requirements, component list (inline editable), assigned games, game assigner
- Budget tab: progress bar, budget items table
- Single ScrollArea wrapping the tab content

### Add Device Modal

- Radix Dialog (centered modal on all breakpoints)
- Form: name, product name, U size, system checkbox, type select (or user input if system)
- Radix Select for device type dropdown

### Game Form Modal

- Radix Dialog (centered modal)
- Form: name, status (Radix Select), cover art URL, resolution, storage, min/rec requirements
- Delete button (with confirm) when editing existing game

## Styling

### Tailwind Configuration

- Extend Tailwind theme with CSS custom properties for colors (light/dark themes)
- Theme tokens defined as CSS variables in a single `@layer base` block in the main CSS file
- `data-theme="light|dark"` attribute on `<html>` toggles variable values
- No component CSS files — everything uses Tailwind utility classes

### Responsive Approach

- Mobile-first: base classes are mobile layout
- `md:` prefix for desktop overrides
- Example: a detail panel is `fixed inset-x-0 bottom-0 h-[60vh]` on mobile, `md:static md:w-80 md:h-full` on desktop
- No `@media` queries written manually

### Hover States

- All hover styles use Tailwind's `hover:` variant which automatically respects `@media (hover: hover)` — no manual media queries needed

## Preserved (Unchanged)

- `src/store/store.ts` — Zustand store, all actions, persistence logic
- `src/types/index.ts` — TypeScript interfaces
- `src/components/SVG/` — all SVG templates, generator, matcher
- `src/data/` — initial-data.json, cpu-tiers.ts, gpu-tiers.ts
- `data/rack-data.json` — persisted state file
- `vite.config.ts` — API plugin for data persistence
- dnd-kit integration — sensors, drag handlers, auto-scroll logic

## Deleted

- `src/theme/variables.css` — replaced by Tailwind theme config
- `src/components/Rack/RackPanel.css`
- `src/components/Games/Games.css`
- `src/components/Detail/DetailPanel.css`
- `src/components/Detail/MobileDetailSheet.tsx` — replaced by Radix Dialog sheet
- `src/components/Detail/MobileDetailSheet.css`

## Component File Structure (New)

```
src/
├── main.tsx
├── index.css                    ← Tailwind directives + theme variables
├── types/index.ts               (unchanged)
├── store/store.ts               (unchanged)
├── data/                        (unchanged)
├── components/
│   ├── App.tsx                  ← Shell: theme, Tabs root, layout
│   ├── NavBar.tsx               ← Top bar: title, U editor, tabs trigger, theme toggle
│   ├── Rack/
│   │   ├── RackView.tsx         ← ScrollArea + rack body + add device button
│   │   ├── RackSlot.tsx         ← Sortable device slot (dnd-kit, mostly unchanged)
│   │   ├── RackRail.tsx         (unchanged)
│   │   └── AddDeviceDialog.tsx  ← Radix Dialog with form
│   ├── Games/
│   │   ├── GamesView.tsx        ← ScrollArea + header + grid
│   │   ├── GameCard.tsx         ← Cover art card (mostly unchanged)
│   │   └── GameFormDialog.tsx   ← Radix Dialog with form
│   ├── Detail/
│   │   ├── DetailSheet.tsx      ← Radix Dialog: bottom sheet (mobile) / side panel (desktop)
│   │   ├── SystemTab.tsx        ← Component list, games, requirements
│   │   ├── BudgetTab.tsx        ← Budget display
│   │   └── AggregatedRequirements.tsx (mostly unchanged)
│   └── SVG/                     (unchanged)
```
