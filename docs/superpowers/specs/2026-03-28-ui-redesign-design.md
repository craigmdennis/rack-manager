# UI Redesign — Design Spec

## Overview

Restyle the Rack Manager app shell to match the UniFi Design Center aesthetic — a polished, product-grade interface with a vertical sidebar, floating content cards, pill tabs, and a blue accent palette. The rack visualization itself (SVG faceplates, rails, U markers, slot rendering) is **out of scope** and stays as-is.

## Goals

1. Replace the horizontal top bar with a narrow vertical icon+label sidebar
2. Swap the orange accent to electric blue (`#006fff`)
3. Adopt floating card containers with generous radii and soft shadows
4. Use pill-style tabs for the detail panel (System/Games/Budget)
5. Redesign both light and dark theme tokens to use cool blue-grey tones
6. Maintain the existing rack core rendering unchanged

## Non-Goals

- Changing SVG device templates, rack rails, or slot styling
- Adding new features or changing data models
- Responsive/mobile layout (can be revisited later)
- Changing the rack view's split layout (rack + detail side by side)

## Inspiration

The UniFi Design Center (screenshots in `inspiration/`) — specifically:
- Dark navy sidebar with icon navigation
- Floating panels with subtle borders and shadows
- Cool-toned background palette (blue-grey, not pure grey)
- Professional "network operations" aesthetic

## Design Decisions

### Layout: Vertical Sidebar

**Before:** Horizontal `NavBar` component at 44px height containing app title, U-size editor, Rack/Games tab triggers, and theme toggle.

**After:** 60px-wide vertical sidebar on the left edge containing:

| Position | Element |
|---|---|
| Top | App logo (blue rounded square with rack icon) |
| Middle | Icon+label nav items: Rack, Games |
| Bottom | Theme toggle (sun/moon) |

Active nav item: subtle background tint + blue icon and label. Inactive: muted grey icon and label.

The main content area fills the remaining width. The rack view continues to use its existing split layout (rack panel + detail panel) inside the content area.

### Color System

#### Accent

Replace orange with electric blue:
- Primary: `#006fff`
- Glow/focus: `rgba(0, 111, 255, 0.25)`
- On dark: same `#006fff` (works on dark backgrounds without adjustment)

#### Light Theme Tokens

| Token | Old | New | Rationale |
|---|---|---|---|
| `--bg-primary` | `#f5f5f5` | `#f0f2f7` | Cool blue-grey tint |
| `--bg-secondary` | `#eaeaea` | `#e8ebf0` | Consistent cool tone |
| `--bg-card` | `#ffffff` | `#ffffff` | Keep white for contrast |
| `--bg-input` | `#ffffff` | `#ffffff` | No change |
| `--text-primary` | `#222222` | `#1a1a2e` | Slightly blue-shifted dark |
| `--text-secondary` | `#666666` | `#5a5d6b` | Cool grey |
| `--text-muted` | `#707070` | `#9ca3af` | Lighter, cooler muted |
| `--border-primary` | `#949494` | `#d1d5e0` | Softer, cooler border |
| `--border-secondary` | `#eeeeee` | `#e4e7ed` | Subtle cool border |
| `--accent` | `#e88000` | `#006fff` | Electric blue |
| `--accent-glow` | `rgba(232,128,0,0.25)` | `rgba(0,111,255,0.25)` | Blue glow |

#### Dark Theme Tokens

| Token | Old | New | Rationale |
|---|---|---|---|
| `--bg-primary` | `#111111` | `#12141a` | Blue-shifted near-black |
| `--bg-secondary` | `#1a1a1a` | `#181a22` | Cool dark |
| `--bg-card` | `#222222` | `#1e2028` | Floating card surface |
| `--bg-input` | `#2a2a2a` | `#252830` | Cool input bg |
| `--text-primary` | `#eeeeee` | `#e8eaed` | Slightly softer white |
| `--text-secondary` | `#aaaaaa` | `#9ca3af` | Cool grey |
| `--text-muted` | `#8a8a8a` | `#6b7080` | Blue-shifted muted |
| `--border-primary` | `#5a5a5a` | `#2a2d36` | Subtle cool border |
| `--border-secondary` | `#2a2a2a` | `#252830` | Very subtle divider |
| `--accent` | `#f59e0b` | `#006fff` | Same blue in dark |
| `--accent-glow` | `rgba(245,158,11,0.25)` | `rgba(0,111,255,0.25)` | Blue glow |

### New Sidebar Tokens

Added for the sidebar specifically:

| Token | Light | Dark |
|---|---|---|
| `--sidebar-bg` | `#ffffff` | `#181a22` |
| `--sidebar-border` | `#e4e7ed` | `#252830` |
| `--sidebar-active-bg` | `#f0f2f7` | `rgba(0,111,255,0.1)` |
| `--sidebar-icon-active` | `#006fff` | `#006fff` |
| `--sidebar-icon-inactive` | `#9ca3af` | `#6b7080` |

### Card Styling

All content panels (rack container, detail panel, game cards) become floating cards:

- **Border radius:** 14px
- **Light mode:** `background: var(--bg-card)` + `box-shadow: 0 2px 8px rgba(0,0,0,0.06)`
- **Dark mode:** `background: var(--bg-card)` + `border: 1px solid var(--border-primary)` (no shadow)
- **Padding:** 16px inner padding

### Tab Styling (Detail Panel)

Replace the current underline-style tabs with pill tabs:

- **Active pill:** `background: #006fff; color: #fff; font-weight: 600; border-radius: 20px; padding: 5px 14px`
- **Inactive pill:** `background: var(--bg-secondary); color: var(--text-muted); border-radius: 20px; padding: 5px 14px`
- **Container:** `display: flex; gap: 6px`

### Typography

- **Font family:** Keep system font stack (`-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif`)
- **App title:** 15px, weight 700, `var(--text-primary)`
- **Section headings:** 13-14px, weight 600
- **Body text:** 12-13px, weight 400
- **Labels/muted:** 10-11px, weight 500, `var(--text-muted)`
- **Sidebar labels:** 9px, weight 500-600

### Button Styling

Primary buttons (Add Device, Add Game, etc.):
- `background: #006fff; color: #fff; font-weight: 600; border-radius: 20px; padding: 6px 16px`
- Hover: slightly lighter blue
- No border

Secondary/ghost buttons keep neutral styling with rounded corners to match.

### Component Rows (System Tab)

Component key-value rows (CPU, GPU, RAM, etc.):
- `background: var(--bg-secondary); border-radius: 8px; padding: 6px 10px`
- Label on left in `var(--text-muted)`, value on right in `var(--text-primary)`
- Stack with 6px gap

### Status Badges

Keep the existing green/amber/red/grey status system but shift to match the cooler palette:

| Status | Light bg | Light text | Dark bg | Dark text |
|---|---|---|---|---|
| Green | `#e8f5e9` | `#2e7d32` | `rgba(46,125,50,0.15)` | `#66bb6a` |
| Amber | `#fff8e1` | `#f57f17` | `rgba(245,127,23,0.15)` | `#ffa726` |
| Red | `#fce4ec` | `#c62828` | `rgba(198,40,40,0.15)` | `#ef5350` |
| Grey | `#eceff1` | `#607d8b` | `rgba(96,125,139,0.15)` | `#90a4ae` |

## Component Changes

### New: `Sidebar.tsx`

Replaces `NavBar.tsx`. Contains:
- App logo (SVG icon in a blue rounded square)
- Rack nav item (icon + "Rack" label)
- Games nav item (icon + "Games" label)
- Theme toggle at bottom
- U-size display/editor moves to the rack panel header (inside `RackView`, not the sidebar)

The `Tabs.Root` wrapper moves from `App.tsx` into the sidebar component, with `Tabs.Trigger` elements styled as icon+label items.

### Modified: `App.tsx`

Layout changes from vertical (navbar on top) to horizontal (sidebar on left):
```
┌──────┬─────────────────────────────┐
│      │                             │
│ Side │      Content Area           │
│ bar  │   (Rack or Games view)      │
│      │                             │
│      │                             │
└──────┴─────────────────────────────┘
```

### Modified: `DetailSheet.tsx`

- Tab triggers become pill-styled
- Card container gets 14px radius and shadow/border treatment
- Internal spacing increased

### Modified: `index.css`

- All theme token values updated per the tables above
- New sidebar tokens added
- Remove the `.bg-accent.text-white` override (blue on white is fine)

### Unchanged

- All SVG template files (`templates/*.tsx`)
- `RackRail.tsx`, `RackSlot.tsx`, `RackView.tsx` (rack core)
- `generator.tsx` (SVG generation)
- Store, types, data files
- Game components (only card border-radius and shadow treatment changes via CSS)

## Constraints

- Rack SVG templates and rail rendering are not modified
- The sidebar must not interfere with the rack's existing proportional layout
- Both themes must pass basic contrast checks (4.5:1 for body text)
- No new dependencies — this is purely CSS tokens + one new component + layout restructure
