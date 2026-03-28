# UI Redesign — Design Spec

## Overview

Restyle the Rack Manager app shell to match the UniFi Design Center aesthetic — a polished, product-grade interface with a vertical sidebar, floating content cards, pill tabs, and a blue accent palette. Additionally, unify the tab-level layout so every view shares the same header pattern, improve the rack visualization background, and update sidebar icons.

## Goals

1. Replace the horizontal top bar with a narrow vertical icon+label sidebar
2. Swap the orange accent to electric blue (`#006fff`)
3. Adopt floating card containers with generous radii and soft shadows
4. Use pill-style tabs for the detail panel (System/Games/Budget)
5. Redesign both light and dark theme tokens to use cool blue-grey tones
6. Maintain the existing rack core rendering unchanged
7. Unify tab header layout — every tab has `{count label}` left and `[+ CTA]` top-right
8. Remove the white card wrapper from the rack background
9. Make rack mounting holes transparent (show page background)
10. Update sidebar icons: "R" logo, controller for Games, simpler rack icon

## Non-Goals

- Changing SVG device templates or slot styling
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
| Top | App logo (blue rounded square with "R" lettermark) |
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

Content panels (detail panel, game cards) use floating cards:

- **Border radius:** 14px
- **Light mode:** `background: var(--bg-card)` + `box-shadow: 0 2px 8px rgba(0,0,0,0.06)`
- **Dark mode:** `background: var(--bg-card)` + `border: 1px solid var(--border-primary)` (no shadow)
- **Padding:** 16px inner padding

**Exception:** The rack visualization does NOT get a card wrapper. It sits directly on `bg-bg-primary` so the rails and devices feel integrated with the page.

### Consistent Tab Header Layout

Every tab view follows an identical header pattern:

```
┌─────────────────────────────────┐
│  {count label}        [+ CTA]  │
│                                 │
│  (content)                      │
└─────────────────────────────────┘
```

- **Left:** Count label — `text-[10px] uppercase tracking-widest text-text-muted`
- **Right:** Primary CTA pill button — `bg-accent rounded-full text-white text-[11px] font-semibold px-4 py-1.5`
- **Container:** `flex justify-between items-center mb-4`

| Tab | Count Label | CTA |
|-----|-------------|-----|
| Games | `"{count} Games"` | `"+ Add Game"` |
| Rack | `"{totalU}U Rack"` | `"+ Add Device"` |

The rack's `"+ Add Device"` button moves from inside the empty slot area to the tab header. Empty slots remain but show only a dashed placeholder without a button label.

### Inline U-Count Editor

The `"{totalU}U Rack"` label in the rack tab header is editable inline:

- **View mode:** Plain text matching the count label style (`text-[10px] uppercase tracking-widest text-text-muted`). `cursor-pointer`, subtle underline on hover.
- **Edit mode:** An `<input>` with identical font size, weight, letter-spacing, line-height, and padding. Fixed width (`w-16`) so the layout does not shift. No border — just `bg-bg-secondary rounded` to indicate editability.
- **Behavior:** Click to enter edit mode. Commits on Enter or blur. Reverts on Escape. Only the numeric portion is editable; the "U Rack" suffix stays as static text beside the input.

### Rack Hole Transparency

Rack mounting holes in `RackRail.tsx` use `var(--rack-hole-fill)` (currently dark black tones). Change to `var(--bg-primary)` — the main page background color — so holes appear to show the wall behind the rack.

- Light: holes render as `#f0f2f7`
- Dark: holes render as `#12141a`

Update the `--rack-hole-fill` token in both themes to equal `--bg-primary`.

### Sidebar Icons

**App Logo — "R" lettermark:**
Replace the current rack SVG with a custom geometric "R" path. White fill on the existing `bg-accent` (#006fff) rounded square. The R has a straight vertical stem, geometric bowl, and an angled leg — a technical/monospace feel, not a serif font render. 16×16 SVG viewBox.

**Games tab — Controller icon:**
The existing controller SVG is already a gamepad shape. Confirmed as correct — no change needed.

**Rack tab — Simplified rack icon:**
Replace the current detailed rack SVG (rectangle with lines and circles) with a simpler icon: a rounded rectangle with 2–3 horizontal lines inside. No mounting hole circles. Cleaner at 20×20 size.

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
- App logo ("R" lettermark SVG in a blue rounded square)
- Rack nav item (simplified rack icon + "Rack" label)
- Games nav item (controller icon + "Games" label)
- Theme toggle at bottom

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

### Modified: `RackView.tsx`

- Remove the `bg-bg-card rounded-[14px] p-4 shadow-sm` card wrapper around the rack
- Add a consistent header: `"{totalU}U Rack"` label (left) + `"+ Add Device"` pill button (right)
- The U-count label becomes an inline editor (click to edit, no layout shift)
- Remove the `"+ Add Device"` text/button from empty slots (keep the dashed placeholder outline only)

### Modified: `RackRail.tsx`

- Change rack hole fill from `var(--rack-hole-fill)` to `var(--bg-primary)` so holes appear transparent

### Modified: `GamesView.tsx`

- Already has the correct header pattern — no structural changes needed
- Confirm CTA button position matches rack tab (top-right, same styling)

### Modified: `DetailSheet.tsx`

- Tab triggers become pill-styled
- Card container gets 14px radius and shadow/border treatment
- Internal spacing increased

### Modified: `index.css`

- All theme token values updated per the tables above
- New sidebar tokens added
- Update `--rack-hole-fill` to equal `--bg-primary` in both themes
- Remove the `.bg-accent.text-white` override (blue on white is fine)

### Unchanged

- All SVG template files (`templates/*.tsx`)
- `RackSlot.tsx` (slot rendering stays as-is, only the empty slot label changes)
- `generator.tsx` (SVG generation)
- Store, types, data files
- Game card components (styling via CSS only)

## Constraints

- Rack SVG templates and device rendering are not modified
- The sidebar must not interfere with the rack's existing proportional layout
- Both themes must pass basic contrast checks (4.5:1 for body text)
- Inline U-count editor must not cause layout shift when entering/exiting edit mode
- No new dependencies — this is CSS tokens + component updates + layout restructure
