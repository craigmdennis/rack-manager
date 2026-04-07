# Component Catalog Design Spec

**Date:** 2026-04-07
**Status:** Draft

## Overview

Add a component catalog to the rack manager app. Components (CPU, GPU, RAM, etc.) become first-class entities -- defined globally, priced, marked as owned or not, and assigned to systems. This mirrors the existing games pattern.

## Data Model

### New: `Component` Interface

```ts
interface Component {
  id: string;
  name: string;           // e.g. "ASUS TUF RTX 3070", "Intel i5-10500"
  type: string;           // free text: "GPU", "CPU", "Motherboard", "Case Fan", etc.
  priceSek: number | null;
  owned: boolean;
  systemIds: string[];    // which systems this component is assigned to
}
```

### New: `AppData.components`

```ts
interface AppData {
  rack: Rack;
  devices: Record<string, Device>;
  games: Record<string, Game>;
  components: Record<string, Component>;  // NEW
}
```

### Removals

From `SystemInfo`:
- `components` (the old `Components` structured object)
- `budget`
- `spent`
- `budgetItems[]`

From `types/index.ts`:
- `Components` interface
- `BudgetItem` interface
- `ShoppingStatus` type

From store `activeTab`:
- Remove `'budget'` option (becomes `'system' | 'games' | 'components'`)

### Updated `SystemInfo`

```ts
interface SystemInfo {
  user: string;
  status: SystemStatus;
  peripherals: string[];
}
```

## Data Migration

On load, detect old-format data and auto-migrate:

1. For each device with `system.components` (old format):
   - For each non-null component value (e.g. `cpu: "Intel i5-10500"`):
     - Create a `Component` entity with:
       - `id`: generated (e.g. `"comp-" + timestamp + index`)
       - `name`: the old string value
       - `type`: the component key capitalized (e.g. `"cpu"` -> `"CPU"`, `"gpu"` -> `"GPU"`, `"motherboard"` -> `"Motherboard"`)
       - `priceSek`: `null`
       - `owned`: `true` if the system's `status` is `"active"`, `false` if `"planning"`
       - `systemIds`: `[device.id]`
   - Strip `components`, `budget`, `spent`, `budgetItems` from the device's `system`
2. If `appData.components` does not exist, initialize as `{}`
3. Save the migrated data

### Type Label Mapping

| Old key       | New type label  |
|---------------|-----------------|
| `cpu`         | CPU             |
| `gpu`         | GPU             |
| `motherboard` | Motherboard     |
| `ram`         | RAM             |
| `psu`         | PSU             |
| `cooler`      | Cooler          |
| `storage`     | Storage         |

## UI Changes

### New: Components Tab (Detail Panel)

Third tab in the detail panel alongside "System" and "Games". Replaces the old "Budget" tab.

**Tab header:** "Components"

**Default view (no component selected):**
- List of all components, grouped by type
- Each row shows: name, type tag, price (if set), owned indicator, assigned system count
- "Add Component" button at top
- Click a row to select and edit

**Component selected / editing:**
- Name field (text input)
- Type field (text input with autocomplete from existing types)
- Price field (number input, SEK)
- Owned toggle (checkbox)
- Assigned systems list with unassign buttons
- Assign to system dropdown
- Delete button

### Updated: System Tab

**Remove:**
- The old 7-row components section
- Budget/spent display

**Add:**
- "Assigned Components" section showing components where `systemIds` includes this device's ID
- Grouped by component type
- Each row: component name, price, owned indicator
- Click to navigate to that component in the Components tab
- Totals at bottom:
  - Total cost: sum of all assigned components' `priceSek`
  - Owned: sum where `owned: true`
  - Remaining: total - owned
- "Assign Component" button to link existing components or create new ones

### Store Changes

**New actions:**
- `addComponent(component: Component)`
- `updateComponent(id: string, updates: Partial<Component>)`
- `removeComponent(id: string)`
- `assignComponent(componentId: string, systemId: string)`
- `unassignComponent(componentId: string, systemId: string)`

**New state:**
- `selectedComponentId: string | null`
- `creatingComponent: boolean`

**Updated:**
- `activeTab: 'system' | 'games' | 'components'`

**Removed:**
- Budget tab references

### Existing Games Tab

No changes. Games continue to work as they do today.

## No-Constraint Design Decisions

- A component can be assigned to multiple systems (no uniqueness enforcement)
- Component types are free text -- no fixed set
- Price is optional (null means "not set", not "free")
- Components exist independently of systems -- unassigned components are valid

## Out of Scope

- Drag and drop for components
- Component images or links
- Currency conversion
- Price history tracking
