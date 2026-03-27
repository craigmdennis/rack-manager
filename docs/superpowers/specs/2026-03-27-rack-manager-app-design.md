# Rack Manager — Design Spec

## Overview

A standalone web application that replaces the current Obsidian vault for managing computer equipment. The centrepiece is an interactive server rack visualiser with SVG front panel representations of each device. A split-view layout pairs the rack with a detail panel for system components, a game library, and budget tracking.

## Goals

1. Visual rack management — see the full 25U rack with schematic SVG front panels for every device
2. Drag-and-drop reordering of devices within the rack
3. Game library as a first-class dimension, assignable to multiple systems (many-to-many)
4. Aggregated minimum system requirements derived from assigned games at 1440p 60fps
5. Light/dark mode with light as default
6. Portable — builds to static files, data stored as JSON

## Non-Goals

- Obsidian integration or markdown file sync
- Drag-and-drop of individual parts between systems
- Real-time multiplayer or cloud sync
- Price tracking or deal evaluation (may revisit later)

## Tech Stack

- **React + TypeScript + Vite** — low complexity, builds to static files
- **dnd-kit** — drag-and-drop for rack reordering
- **zustand** — lightweight state management
- **CSS custom properties** — light/dark theming
- **JSON file** — data store, loaded on start, saved on change via localStorage (exportable/importable)

## Layout

### Split View (50/50)

| Left Panel (50%) | Right Panel (50%) |
|---|---|
| Full 25U rack with SVG front panels | Tabbed detail panel |
| U numbers along left edge | Tabs: System, Games, Budget |
| Devices rendered as SVGs at correct U heights | Content changes based on selected device/tab |
| Empty slots shown as dashed outlines | |
| Drag-and-drop to reorder | |
| "+ Add Device" button at bottom | |
| Light/dark toggle in rack header | |

### Rack Panel

- Displays all 25 U slots, always — no collapsing or fading
- Each device rendered as an inline SVG at proportional height (1U = 24px base, 4U = 96px, etc.)
- Selected device highlighted with an orange border/glow
- Click a device to select it and populate the right panel
- Drag handle on devices for reordering within the rack
- Empty slots shown as dashed outlines with U numbers

### Right Panel Tabs

**System Tab** (shown when a system device is selected):
- System name, status badge, user
- Aggregated minimum requirements block (see section below)
- Components list (CPU, GPU, RAM, PSU, Storage, Cooler, Motherboard)
- Assigned games with cover art thumbnails, × to unassign
- "+ Assign Game" button to pick from game library
- Peripherals list

**Games Tab** (top-level dimension, always available):
- Grid of all games as cards with cover art, status badge, and system assignment tags
- "+ Add Game" button
- Click a game card to view/edit its details (name, requirements, cover art, resolution, storage)
- System tags on each card show which systems the game is assigned to (colour-coded)

**Budget Tab** (shown when a planning-status system is selected):
- Budget total and spent
- Target specs table with price thresholds
- Shopping status per part

## Data Model

### JSON Structure

```json
{
  "rack": {
    "totalU": 25,
    "slots": [
      { "startU": 1, "deviceId": "patch-panel-1" },
      { "startU": 2, "deviceId": "udm-pro" },
      { "startU": 6, "deviceId": "gaming-pc" }
    ]
  },
  "devices": {
    "gaming-pc": {
      "id": "gaming-pc",
      "name": "Gaming PC",
      "productName": "Silverstone RM44",
      "type": "system",
      "uSize": 4,
      "svg": "<svg>...</svg>",
      "system": {
        "user": "Craig",
        "status": "active",
        "components": {
          "cpu": "Intel i5-10500",
          "gpu": "ASUS TUF RTX 3070",
          "motherboard": null,
          "ram": null,
          "psu": "Corsair RM850x (2024)",
          "cooler": "Noctua NH-D15",
          "storage": "NVMe 1TB"
        },
        "peripherals": ["8BitDo Ultimate Wireless 2.4G"],
        "budget": null,
        "spent": null
      }
    },
    "udm-pro": {
      "id": "udm-pro",
      "name": "UDM Pro",
      "productName": "Ubiquiti UDM Pro",
      "type": "network",
      "uSize": 1,
      "svg": "<svg>...</svg>",
      "system": null
    }
  },
  "games": {
    "cyberpunk-2077": {
      "id": "cyberpunk-2077",
      "name": "Cyberpunk 2077",
      "coverArt": "https://...",
      "status": "target",
      "resolution": "1440p",
      "storageGb": 70,
      "requirements": {
        "minGpu": "GTX 1060",
        "recGpu": "RTX 2060 Super",
        "minCpu": "Intel i7-6700",
        "recCpu": "Intel i7-12700",
        "minRam": 12,
        "recRam": 16
      },
      "systemIds": ["gaming-pc"]
    }
  }
}
```

### Device Types

- `system` — has components, can have games assigned (Gaming PC, Unraid Server, Wife Gaming PC)
- `network` — networking gear (UDM Pro, POE switch)
- `power` — UPS/battery (APC)
- `cooling` — fan units
- `storage` — NAS shelves (if added separately from systems)
- `utility` — shelves, blanking panels, patch panels

### Game-to-System Relationship

- Many-to-many: a game has a `systemIds` array
- A game can be assigned to multiple systems (e.g., Indiana Jones → Gaming PC + Wife Gaming PC)
- Assignment happens on the System tab via "+ Assign Game"
- Removal via × on the assigned game row

## Aggregated Minimum Requirements

Displayed on the System tab, above the components list. Derives the highest recommended requirement across all assigned games targeting 1440p 60fps.

### Calculation

For each requirement field, take the maximum across all assigned games:
- **GPU**: highest `recGpu` (requires a GPU tier ranking lookup)
- **CPU**: highest `recCpu` (requires a CPU tier ranking lookup)
- **RAM**: highest `recRam` (simple numeric max)
- **Storage**: sum of all `storageGb` values (need space for all games)

### GPU/CPU Tier Ranking

A static lookup table mapping common GPUs and CPUs to a numeric tier. This does not need to be exhaustive — it covers the parts likely to appear in this system (GTX 1060 through RTX 4080, Intel 6th-12th gen, Ryzen 3000-5000 series). Unknown parts default to "unranked" and skip the comparison.

### Display

Each requirement row shows:
- The aggregated target value
- The system's actual component
- A status indicator:
  - **Green** — actual meets or exceeds target
  - **Amber** — actual is within one tier of target
  - **Red** — actual is below target
  - **Grey** — cannot compare (unranked or missing data)

### Example

Gaming PC with Cyberpunk 2077 (rec: RTX 2060 Super, i7-12700, 16GB, 70GB) and Warzone (rec: GTX 1660, i5-2500K, 12GB, 125GB):

| Requirement | Target | Actual | Status |
|---|---|---|---|
| GPU | RTX 2060 Super | RTX 3070 | Green |
| CPU | i7-12700 | i5-10500 | Red |
| RAM | 16GB | TBD | Grey |
| Storage | 195GB | 1TB | Green |

## SVG Front Panel Generation

### Approach

Template-based generator with product keyword matching. When a device is added with a product name, the system:

1. Matches keywords in the product name against a template library
2. Selects the best-matching template
3. Generates an SVG with correct U height, brand name, and characteristic visual features
4. Stores the SVG string in the device record

### Template Library

Templates are React components or SVG generator functions keyed by patterns:

| Pattern | Template | Visual Features |
|---|---|---|
| `ubiquiti\|unifi\|udm\|usg` | Ubiquiti Network | Dark blue faceplate, status LED, port row, brand text |
| `silverstone.*rm44\|4u.*rackmount` | 4U Rackmount PC | Black faceplate, drive bays, power button, ventilation slats, I/O panel |
| `silverstone.*rm21\|2u.*server` | 2U Server | Black faceplate, drive bays, status LED, ventilation, brand text |
| `apc\|ups\|battery` | UPS | Black faceplate, APC branding, battery level bars, LCD display |
| `patch.*panel` | Patch Panel | Light grey, rows of RJ45 ports |
| `fan\|cooling` | Fan Unit | Light grey, circular fan outlines |
| `shelf\|blanking` | Shelf/Blank | Light grey, minimal |
| `poe\|switch` | Network Switch | Dark blue, dense port grid, status LED |

### Fallback Template

If no pattern matches: a generic faceplate at the correct U height with the product name centred, subtle ventilation pattern, and a neutral colour scheme.

### SVG Specifications

- ViewBox width: 400 (consistent across all templates)
- ViewBox height: `uSize * 24`
- Rendered at 100% width of the rack column
- Colour palette adapts to light/dark mode via CSS custom properties where practical, though device-specific colours (Ubiquiti blue, APC red) remain fixed

## Light/Dark Mode

- Toggle in the rack panel header (sun/moon icons)
- Default: light mode
- Implementation: CSS custom properties on `:root` toggled via a `data-theme` attribute
- Rack frame, empty slots, detail panel backgrounds, and text colours all theme-aware
- Device SVGs: rack-coloured elements (backgrounds, borders) adapt; brand-specific colours stay fixed
- Preference persisted in localStorage

## Migration

One-time import from the existing Obsidian markdown files:

1. Parse YAML frontmatter from all `Systems/*.md` and `Games/*.md` files
2. Map to the JSON data model
3. Generate SVGs for each device based on product names and case info
4. Set up rack slot positions (user provided initial layout)
5. Establish game-to-system assignments based on the `user` field in game files

This is a dev-time script, not a runtime feature. After migration the markdown files are no longer the source of truth.

## Interactions

| Action | Mechanism |
|---|---|
| Select device | Click device in rack → right panel shows System tab |
| Reorder rack | Drag device up/down in rack → slot positions update |
| Add device | "+ Add Device" → form: name, product name, type, U size → SVG generated → placed in first available slot |
| Edit device | Click component row in System tab → inline edit |
| Add game | Games tab → "+ Add Game" → form: name, requirements, resolution, storage → cover art fetched |
| Assign game | System tab → "+ Assign Game" → picker from game library → game's systemIds updated |
| Unassign game | System tab → × on game row → game's systemIds updated |
| Toggle theme | Sun/moon toggle → light/dark switch |
| Export data | Export button → downloads JSON file |
| Import data | Import button → loads JSON file |

## Cover Art

When adding a game, the system attempts to fetch cover art:

1. User enters game name
2. App searches SteamGridDB or RAWG API by name
3. Displays top result for confirmation
4. Stores the image URL in the game record
5. Fallback: a gradient placeholder with the game title (as shown in mockups)

API key stored in the app's environment config. If no API is configured, the gradient fallback is used for all games.

## File Structure

```
rack-manager/
├── public/
├── src/
│   ├── components/
│   │   ├── Rack/
│   │   │   ├── RackPanel.tsx
│   │   │   ├── RackSlot.tsx
│   │   │   └── EmptySlot.tsx
│   │   ├── Detail/
│   │   │   ├── DetailPanel.tsx
│   │   │   ├── SystemTab.tsx
│   │   │   ├── GamesTab.tsx
│   │   │   ├── BudgetTab.tsx
│   │   │   └── AggregatedRequirements.tsx
│   │   ├── Games/
│   │   │   ├── GameCard.tsx
│   │   │   ├── GameForm.tsx
│   │   │   └── GameAssigner.tsx
│   │   ├── SVG/
│   │   │   ├── templates/
│   │   │   │   ├── ubiquiti.tsx
│   │   │   │   ├── rackmount-pc.tsx
│   │   │   │   ├── ups.tsx
│   │   │   │   ├── patch-panel.tsx
│   │   │   │   ├── fan-unit.tsx
│   │   │   │   ├── network-switch.tsx
│   │   │   │   ├── shelf.tsx
│   │   │   │   └── fallback.tsx
│   │   │   ├── generator.ts
│   │   │   └── matcher.ts
│   │   ├── ThemeToggle.tsx
│   │   └── App.tsx
│   ├── store/
│   │   └── store.ts
│   ├── data/
│   │   ├── initial-data.json
│   │   ├── gpu-tiers.ts
│   │   └── cpu-tiers.ts
│   ├── types/
│   │   └── index.ts
│   ├── theme/
│   │   └── variables.css
│   └── main.tsx
├── scripts/
│   └── migrate-markdown.ts
├── index.html
├── package.json
├── tsconfig.json
└── vite.config.ts
```

## Constraints

- All prices in SEK (budget tab)
- Resolution target: 1440p at 60fps for requirement aggregation
- Rack: 25U fixed
- Portable: no backend server, data in localStorage with JSON export/import
