# Component Catalog Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a component catalog where hardware components (GPU, CPU, etc.) are first-class entities with price and ownership, assignable to systems -- mirroring the games pattern.

**Architecture:** New `Component` entity stored at `appData.components`. Components have free-text types, optional SEK price, owned boolean, and `systemIds[]` for system assignment. Old per-system `components` object is migrated to catalog entries on data load. New "Components" tab in sidebar + detail sheet for CRUD and assignment.

**Tech Stack:** React, TypeScript, Zustand, Radix UI (ScrollArea, Tabs), Tailwind CSS

---

## File Structure

| File | Action | Responsibility |
|------|--------|----------------|
| `src/types/index.ts` | Modify | Add `Component` interface, update `AppData`, slim down `SystemInfo`, remove `Components`/`BudgetItem`/`ShoppingStatus` |
| `src/store/store.ts` | Modify | Add `components` to state, add CRUD + assign/unassign actions, update `activeTab` type, add migration logic, update `addDevice` default system shape, remove budget references |
| `src/components/Components/ComponentsView.tsx` | Create | Main grid view for component catalog (mirrors `GamesView`) |
| `src/components/Components/ComponentCard.tsx` | Create | Card for each component in the grid (mirrors `GameCard`) |
| `src/components/Components/ComponentDetailSheet.tsx` | Create | Detail sheet for viewing/editing/creating a component (mirrors `GameDetailSheet`) |
| `src/components/Detail/SystemTab.tsx` | Modify | Replace old 7-row components section with assigned-components list from catalog, add totals |
| `src/components/Detail/AggregatedRequirements.tsx` | Modify | Read GPU/CPU/RAM/storage from catalog components instead of old `device.system.components` |
| `src/components/Detail/DetailSheet.tsx` | Modify | Replace "Budget" tab with "Components" tab, remove `BudgetTab` import, update `SystemInfo` shape in create/edit |
| `src/components/Detail/BudgetTab.tsx` | Delete | Replaced by component catalog |
| `src/components/App.tsx` | Modify | Add "Components" view tab, render `ComponentsView` and `ComponentDetailSheet` |
| `src/components/Sidebar.tsx` | Modify | Add "Components" nav item |
| `src/data/initial-data.json` | Modify | Add `components: {}` key |
| `data/rack-data.json` | Modify | Add `components: {}` key |

---

### Task 1: Update Type Definitions

**Files:**
- Modify: `src/types/index.ts`

- [ ] **Step 1: Add `Component` interface and update types**

Replace the contents of `src/types/index.ts` with:

```ts
export type DeviceType = 'system' | 'network' | 'power' | 'cooling' | 'storage' | 'utility' | 'shelf';
export type SystemStatus = 'active' | 'planning' | 'retired';

export interface Component {
  id: string;
  name: string;
  type: string;
  priceSek: number | null;
  owned: boolean;
  systemIds: string[];
}

export interface SystemInfo {
  user: string;
  status: SystemStatus;
  peripherals: string[];
}

export interface Device {
  id: string;
  name: string;
  productName: string;
  type: DeviceType;
  uSize: number;
  system: SystemInfo | null;
}

export interface GameRequirements {
  minGpu: string;
  recGpu: string;
  minCpu: string;
  recCpu: string;
  minRam: number;
  recRam: number;
}

export interface Game {
  id: string;
  name: string;
  coverArt: string | null;
  resolution: string;
  storageGb: number | null;
  requirements: GameRequirements;
  systemIds: string[];
}

export interface RackSlot {
  startU: number;
  deviceId: string;
}

export interface Rack {
  totalU: number;
  slots: RackSlot[];
}

export interface AppData {
  rack: Rack;
  devices: Record<string, Device>;
  games: Record<string, Game>;
  components: Record<string, Component>;
}

export type RequirementStatus = 'green' | 'amber' | 'red' | 'grey';

export interface AggregatedRequirement {
  label: string;
  target: string;
  actual: string;
  status: RequirementStatus;
}
```

- [ ] **Step 2: Verify TypeScript compiles (expect errors in other files -- that's expected at this stage)**

Run: `cd rack-manager && npx tsc --noEmit 2>&1 | head -30`
Expected: Errors in `store.ts`, `SystemTab.tsx`, `BudgetTab.tsx`, `DetailSheet.tsx`, `AggregatedRequirements.tsx` referencing removed types. This confirms the type changes propagated.

- [ ] **Step 3: Commit**

```bash
git add src/types/index.ts
git commit -m "refactor: replace per-system components with Component catalog type

Add Component interface with id, name, type, priceSek, owned, systemIds.
Remove Components, BudgetItem, ShoppingStatus types.
Slim SystemInfo to user, status, peripherals."
```

---

### Task 2: Update Store with Migration and CRUD

**Files:**
- Modify: `src/store/store.ts`
- Modify: `src/data/initial-data.json`
- Modify: `data/rack-data.json`

- [ ] **Step 1: Add `components: {}` to initial data files**

In `src/data/initial-data.json`, add `"components": {}` as a top-level key alongside `rack`, `devices`, `games`.

In `data/rack-data.json`, add `"components": {}` as a top-level key alongside `rack`, `devices`, `games`.

- [ ] **Step 2: Add migration function to store**

Add this function above the `useStore` definition in `src/store/store.ts`:

```ts
const COMPONENT_TYPE_LABELS: Record<string, string> = {
  cpu: 'CPU', gpu: 'GPU', motherboard: 'Motherboard',
  ram: 'RAM', psu: 'PSU', cooler: 'Cooler', storage: 'Storage',
};

function migrateData(data: AppData): AppData {
  // Already migrated
  if (data.components && typeof data.components === 'object') {
    // Check if any device still has old-format components
    let needsMigration = false;
    for (const device of Object.values(data.devices)) {
      const sys = device.system as Record<string, unknown> | null;
      if (sys && sys.components && typeof sys.components === 'object' && !Array.isArray(sys.components)) {
        const comps = sys.components as Record<string, unknown>;
        // Old format: values are strings or null, not Component objects
        const firstValue = Object.values(comps)[0];
        if (firstValue === null || typeof firstValue === 'string') {
          needsMigration = true;
          break;
        }
      }
    }
    if (!needsMigration) return data;
  }

  const components: Record<string, Component> = { ...(data.components || {}) };
  const devices: Record<string, Device> = {};

  for (const [deviceId, device] of Object.entries(data.devices)) {
    const sys = device.system as Record<string, unknown> | null;
    if (sys && sys.components && typeof sys.components === 'object' && !Array.isArray(sys.components)) {
      const oldComponents = sys.components as Record<string, string | null>;
      for (const [key, value] of Object.entries(oldComponents)) {
        if (value) {
          const compId = `comp-${deviceId}-${key}`;
          components[compId] = {
            id: compId,
            name: value,
            type: COMPONENT_TYPE_LABELS[key] || key,
            priceSek: null,
            owned: (sys.status as string) === 'active',
            systemIds: [deviceId],
          };
        }
      }
      devices[deviceId] = {
        ...device,
        system: {
          user: (sys.user as string) || '',
          status: (sys.status as SystemStatus) || 'planning',
          peripherals: (sys.peripherals as string[]) || [],
        },
      };
    } else {
      devices[deviceId] = device;
    }
  }

  return { rack: data.rack, devices, games: data.games, components };
}
```

- [ ] **Step 3: Update `loadData` to run migration**

Change `loadData()` to:

```ts
function loadData(): AppData {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored) {
    try {
      return migrateData(JSON.parse(stored) as AppData);
    } catch {
      // Fall through to initial data
    }
  }
  return migrateData(initialData as AppData);
}
```

Also update `loadFromServer` to migrate:

```ts
async function loadFromServer(): Promise<AppData | null> {
  try {
    const res = await fetch('/api/data');
    if (res.ok) {
      const data = migrateData(await res.json() as AppData);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      return data;
    }
  } catch {
    // Server not available
  }
  return null;
}
```

- [ ] **Step 4: Update AppStore interface**

Replace the `AppStore` interface with:

```ts
interface AppStore extends AppData {
  selectedDeviceId: string | null;
  selectedGameId: string | null;
  selectedComponentId: string | null;
  activeTab: 'system' | 'games' | 'components';
  theme: 'light' | 'dark';
  creatingDevice: boolean;
  creatingGame: boolean;
  creatingComponent: boolean;
  creatingAtU: number | null;

  selectDevice: (id: string | null) => void;
  selectGame: (id: string | null) => void;
  selectComponent: (id: string | null) => void;
  setActiveTab: (tab: 'system' | 'games' | 'components') => void;
  toggleTheme: () => void;

  // Rack
  setTotalU: (totalU: number) => void;
  addDevice: (device: Device, startU: number) => void;
  removeDevice: (id: string) => void;
  updateDevice: (id: string, updates: Partial<Device>) => void;
  // Creating
  startCreatingDevice: (atU?: number) => void;
  startCreatingGame: () => void;
  startCreatingComponent: () => void;
  stopCreating: () => void;

  // Games
  addGame: (game: Game) => void;
  updateGame: (id: string, updates: Partial<Game>) => void;
  removeGame: (id: string) => void;
  assignGame: (gameId: string, systemId: string) => void;
  unassignGame: (gameId: string, systemId: string) => void;

  // Components
  addComponent: (component: Component) => void;
  updateComponent: (id: string, updates: Partial<Component>) => void;
  removeComponent: (id: string) => void;
  assignComponent: (componentId: string, systemId: string) => void;
  unassignComponent: (componentId: string, systemId: string) => void;

  // Data management
  exportData: () => string;
  importData: (json: string) => void;
  resetData: () => void;
  syncFromServer: () => Promise<void>;
}
```

- [ ] **Step 5: Update store implementation**

In the `create<AppStore>` body, update initial state:

```ts
selectedComponentId: null,
creatingComponent: false,
```

Add `selectComponent`:

```ts
selectComponent: (id) => set({ selectedComponentId: id }),
```

Update `setActiveTab` type (already correct from interface).

Update `saveData` calls to include `components`:

```ts
function saveData(data: AppData) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  fetch('/api/data', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  }).catch(() => {});
}
```

In every action that calls `saveData`, include `components` in the data:

```ts
saveData({ rack: next.rack, devices: next.devices, games: next.games, components: next.components });
```

Update `removeDevice` to also clean up component assignments:

```ts
removeDevice: (id) => {
  set((state) => {
    const { [id]: _, ...devices } = state.devices;
    const slots = state.rack.slots.filter((s) => s.deviceId !== id);
    const games = { ...state.games };
    for (const [gid, game] of Object.entries(games)) {
      if (game.systemIds.includes(id)) {
        games[gid] = { ...game, systemIds: game.systemIds.filter((s) => s !== id) };
      }
    }
    const components = { ...state.components };
    for (const [cid, comp] of Object.entries(components)) {
      if (comp.systemIds.includes(id)) {
        components[cid] = { ...comp, systemIds: comp.systemIds.filter((s) => s !== id) };
      }
    }
    const next = {
      ...state,
      devices,
      games,
      components,
      rack: { ...state.rack, slots },
      selectedDeviceId: state.selectedDeviceId === id ? null : state.selectedDeviceId,
    };
    saveData({ rack: next.rack, devices: next.devices, games: next.games, components: next.components });
    return next;
  });
},
```

Update `addDevice` default system shape (remove old `components`, `budget`, `spent`, `budgetItems`). The new system shape when creating a device of type `system` is:

```ts
system: deviceIsSystem
  ? { user: '', status: 'planning' as const, peripherals: [] }
  : null,
```

Note: this change is in `DetailSheet.tsx` (Task 6), not in `store.ts`. The store's `addDevice` just stores whatever is passed.

Add `startCreatingComponent`:

```ts
startCreatingComponent: () => set({
  creatingComponent: true,
  creatingDevice: false,
  creatingGame: false,
  creatingAtU: null,
  selectedDeviceId: null,
  selectedGameId: null,
  selectedComponentId: null,
}),
```

Update `stopCreating`:

```ts
stopCreating: () => set({ creatingDevice: false, creatingGame: false, creatingComponent: false, creatingAtU: null }),
```

Add component CRUD actions:

```ts
addComponent: (component) => {
  set((state) => {
    const components = { ...state.components, [component.id]: component };
    const next = { ...state, components };
    saveData({ rack: next.rack, devices: next.devices, games: next.games, components: next.components });
    return next;
  });
},

updateComponent: (id, updates) => {
  set((state) => {
    const component = state.components[id];
    if (!component) return state;
    const components = { ...state.components, [id]: { ...component, ...updates } };
    const next = { ...state, components };
    saveData({ rack: next.rack, devices: next.devices, games: next.games, components: next.components });
    return next;
  });
},

removeComponent: (id) => {
  set((state) => {
    const { [id]: _, ...components } = state.components;
    const next = {
      ...state,
      components,
      selectedComponentId: state.selectedComponentId === id ? null : state.selectedComponentId,
    };
    saveData({ rack: next.rack, devices: next.devices, games: next.games, components: next.components });
    return next;
  });
},

assignComponent: (componentId, systemId) => {
  set((state) => {
    const component = state.components[componentId];
    if (!component || component.systemIds.includes(systemId)) return state;
    const components = {
      ...state.components,
      [componentId]: { ...component, systemIds: [...component.systemIds, systemId] },
    };
    const next = { ...state, components };
    saveData({ rack: next.rack, devices: next.devices, games: next.games, components: next.components });
    return next;
  });
},

unassignComponent: (componentId, systemId) => {
  set((state) => {
    const component = state.components[componentId];
    if (!component) return state;
    const components = {
      ...state.components,
      [componentId]: { ...component, systemIds: component.systemIds.filter((s) => s !== systemId) },
    };
    const next = { ...state, components };
    saveData({ rack: next.rack, devices: next.devices, games: next.games, components: next.components });
    return next;
  });
},
```

Update `exportData`:

```ts
exportData: () => {
  const { rack, devices, games, components } = get();
  return JSON.stringify({ rack, devices, games, components }, null, 2);
},
```

Update `importData`:

```ts
importData: (json) => {
  try {
    const data = migrateData(JSON.parse(json) as AppData);
    saveData(data);
    set({ ...data, selectedDeviceId: null, selectedGameId: null, selectedComponentId: null, activeTab: 'system' });
  } catch (e) {
    console.error('Invalid import data:', e);
  }
},
```

Update `resetData`:

```ts
resetData: () => {
  const data = migrateData(initialData as AppData);
  saveData(data);
  set({ ...data, selectedDeviceId: null, selectedGameId: null, selectedComponentId: null, activeTab: 'system' });
},
```

- [ ] **Step 6: Verify TypeScript compiles for store**

Run: `cd rack-manager && npx tsc --noEmit 2>&1 | head -30`
Expected: Errors should now only be in UI components (`SystemTab.tsx`, `BudgetTab.tsx`, `DetailSheet.tsx`, `AggregatedRequirements.tsx`), not in `store.ts` or `types/index.ts`.

- [ ] **Step 7: Commit**

```bash
git add src/store/store.ts src/data/initial-data.json data/rack-data.json
git commit -m "feat: add component catalog to store with migration

Migrate old per-system components to catalog entries on data load.
Add CRUD + assign/unassign actions for components.
Clean up component assignments when a device is removed."
```

---

### Task 3: Update AggregatedRequirements to Use Catalog

**Files:**
- Modify: `src/components/Detail/AggregatedRequirements.tsx`

- [ ] **Step 1: Update `computeAggregatedRequirements` and the component**

The function currently takes `components: Components` (the old 7-key object). Change it to accept `assignedComponents: Component[]` (catalog entries assigned to this system) and extract values by type.

Replace the entire file with:

```tsx
import { useStore } from '../../store/store';
import { getGpuTier, normalizeGpuName } from '../../data/gpu-tiers';
import { getCpuTier, normalizeCpuName } from '../../data/cpu-tiers';
import type { AggregatedRequirement, RequirementStatus, Game, Component } from '../../types';

function compareHardware(
  actualName: string | null, targetName: string,
  getTier: (name: string) => number | null, normalize: (name: string) => string | null
): { actual: string; status: RequirementStatus } {
  if (!actualName) return { actual: 'TBD', status: 'grey' };
  if (!targetName) return { actual: normalize(actualName) || actualName, status: 'grey' };
  const actualTier = getTier(actualName);
  const targetTier = getTier(targetName);
  const displayName = normalize(actualName) || actualName;
  if (actualTier === null || targetTier === null) return { actual: displayName, status: 'grey' };
  if (actualTier >= targetTier) return { actual: displayName, status: 'green' };
  if (actualTier >= targetTier - 5) return { actual: displayName, status: 'amber' };
  return { actual: displayName, status: 'red' };
}

function findComponentByType(components: Component[], type: string): string | null {
  const comp = components.find((c) => c.type.toLowerCase() === type.toLowerCase());
  return comp?.name || null;
}

export function computeAggregatedRequirements(games: Game[], assignedComponents: Component[]): AggregatedRequirement[] {
  if (games.length === 0) return [];
  let highestGpu = ''; let highestGpuTier = -1;
  for (const game of games) { const tier = getGpuTier(game.requirements.recGpu); if (tier !== null && tier > highestGpuTier) { highestGpuTier = tier; highestGpu = normalizeGpuName(game.requirements.recGpu) || game.requirements.recGpu; } }
  let highestCpu = ''; let highestCpuTier = -1;
  for (const game of games) { const tier = getCpuTier(game.requirements.recCpu); if (tier !== null && tier > highestCpuTier) { highestCpuTier = tier; highestCpu = normalizeCpuName(game.requirements.recCpu) || game.requirements.recCpu; } }
  const highestRam = Math.max(...games.map((g) => g.requirements.recRam).filter((r) => r > 0), 0);
  const totalStorage = games.reduce((sum, g) => sum + (g.storageGb || 0), 0);
  const results: AggregatedRequirement[] = [];

  const gpuName = findComponentByType(assignedComponents, 'GPU');
  const gpu = compareHardware(gpuName, highestGpu, getGpuTier, normalizeGpuName);
  results.push({ label: 'GPU', target: highestGpu || '—', actual: gpu.actual, status: highestGpu ? gpu.status : 'grey' });

  const cpuName = findComponentByType(assignedComponents, 'CPU');
  const cpu = compareHardware(cpuName, highestCpu, getCpuTier, normalizeCpuName);
  results.push({ label: 'CPU', target: highestCpu || '—', actual: cpu.actual, status: highestCpu ? cpu.status : 'grey' });

  const ramName = findComponentByType(assignedComponents, 'RAM');
  let ramStatus: RequirementStatus = 'grey'; let ramDisplay = 'TBD';
  if (ramName) {
    const match = ramName.match(/(\d+)\s*GB/i);
    if (match && highestRam > 0) { const actualGb = parseInt(match[1], 10); ramDisplay = `${actualGb}GB`; if (actualGb >= highestRam) ramStatus = 'green'; else if (actualGb >= highestRam * 0.75) ramStatus = 'amber'; else ramStatus = 'red'; }
    else { ramDisplay = ramName; }
  }
  results.push({ label: 'RAM', target: highestRam > 0 ? `${highestRam}GB` : '—', actual: ramDisplay, status: highestRam > 0 ? ramStatus : 'grey' });

  const storageName = findComponentByType(assignedComponents, 'Storage');
  let storageStatus: RequirementStatus = 'grey'; let storageDisplay = 'TBD';
  if (storageName) {
    const tbMatch = storageName.match(/(\d+)\s*TB/i); const gbMatch = storageName.match(/(\d+)\s*GB/i);
    let actualGb = 0;
    if (tbMatch) { actualGb = parseInt(tbMatch[1], 10) * 1000; storageDisplay = storageName; }
    else if (gbMatch) { actualGb = parseInt(gbMatch[1], 10); storageDisplay = storageName; }
    if (actualGb > 0 && totalStorage > 0) { if (actualGb >= totalStorage) storageStatus = 'green'; else if (actualGb >= totalStorage * 0.75) storageStatus = 'amber'; else storageStatus = 'red'; }
  }
  results.push({ label: 'Storage', target: totalStorage > 0 ? `${totalStorage}GB` : '—', actual: storageDisplay, status: totalStorage > 0 ? storageStatus : 'grey' });
  return results;
}

const STATUS_DOT: Record<string, string> = { green: 'bg-green-500', amber: 'bg-amber-500', red: 'bg-red-500', grey: 'bg-gray-400' };
const STATUS_LABEL: Record<string, string> = { green: 'Meets requirements', amber: 'Below recommended', red: 'Below minimum', grey: 'Unknown' };

interface Props { deviceId: string; }

export function AggregatedRequirements({ deviceId }: Props) {
  const { games, devices, components } = useStore();
  const device = devices[deviceId];
  if (!device?.system) return null;
  const assignedGames = Object.values(games).filter((g) => g.systemIds.includes(deviceId));
  const assignedComponents = Object.values(components).filter((c) => c.systemIds.includes(deviceId));
  const requirements = computeAggregatedRequirements(assignedGames, assignedComponents);
  if (requirements.length === 0) return null;

  return (
    <div className="mb-5 p-3.5 bg-bg-secondary rounded-lg">
      <div className="text-[10px] uppercase tracking-widest text-text-muted mb-2">Minimum Requirements (1440p 60fps)</div>
      <div className="flex flex-col gap-1.5">
        {requirements.map((req) => (
          <div key={req.label} className="grid grid-cols-[60px_1fr_1fr_8px] gap-2 items-center py-1.5 text-[11px]">
            <span className="text-text-muted font-semibold uppercase text-[9px]">{req.label}</span>
            <span className="text-text-secondary">{req.target}</span>
            <span className="text-text-primary">{req.actual}</span>
            <span className={`w-2 h-2 rounded-full ${STATUS_DOT[req.status]}`} aria-label={STATUS_LABEL[req.status]} title={STATUS_LABEL[req.status]} />
          </div>
        ))}
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add src/components/Detail/AggregatedRequirements.tsx
git commit -m "refactor: update AggregatedRequirements to read from component catalog

Look up GPU/CPU/RAM/Storage by component type from catalog instead
of old per-system components object."
```

---

### Task 4: Update SystemTab to Show Catalog Components

**Files:**
- Modify: `src/components/Detail/SystemTab.tsx`

- [ ] **Step 1: Rewrite SystemTab**

Replace the entire file. The old 7-row editable components section is replaced with a list of assigned catalog components grouped by type, plus totals and an assign button.

```tsx
import { useState } from 'react';
import { useStore } from '../../store/store';
import { AggregatedRequirements } from './AggregatedRequirements';

interface Props {
  deviceId: string;
}

export function SystemTab({ deviceId }: Props) {
  const { devices, games, components, unassignGame, assignGame, unassignComponent, assignComponent, selectComponent } = useStore();
  const device = devices[deviceId];
  const [showGameAssigner, setShowGameAssigner] = useState(false);
  const [showComponentAssigner, setShowComponentAssigner] = useState(false);

  if (!device?.system) return <div className="flex-1 p-5"><p className="text-text-muted">Select a system to view details.</p></div>;

  const assignedGames = Object.values(games).filter((g) => g.systemIds.includes(deviceId));
  const unassignedGames = Object.values(games).filter((g) => !g.systemIds.includes(deviceId));

  const assignedComponents = Object.values(components).filter((c) => c.systemIds.includes(deviceId));
  const unassignedComponents = Object.values(components).filter((c) => !c.systemIds.includes(deviceId));

  // Group assigned components by type
  const groupedComponents: Record<string, typeof assignedComponents> = {};
  for (const comp of assignedComponents) {
    const type = comp.type || 'Other';
    if (!groupedComponents[type]) groupedComponents[type] = [];
    groupedComponents[type].push(comp);
  }
  const sortedTypes = Object.keys(groupedComponents).sort();

  // Totals
  const totalCost = assignedComponents.reduce((sum, c) => sum + (c.priceSek || 0), 0);
  const ownedCost = assignedComponents.filter((c) => c.owned).reduce((sum, c) => sum + (c.priceSek || 0), 0);
  const remaining = totalCost - ownedCost;

  return (
    <div className="p-5">
      <AggregatedRequirements deviceId={deviceId} />

      {/* Assigned Components */}
      <div className="text-[10px] uppercase tracking-widest text-text-muted mb-2">Components</div>
      {assignedComponents.length === 0 && <p className="text-text-muted text-xs mb-3">No components assigned</p>}
      {sortedTypes.map((type) => (
        <div key={type} className="mb-3">
          <div className="text-[9px] uppercase tracking-widest text-text-faint mb-1">{type}</div>
          <div className="flex flex-col gap-1">
            {groupedComponents[type].map((comp) => (
              <div
                key={comp.id}
                className="flex items-center gap-2 px-3 py-2 bg-bg-secondary rounded-lg cursor-pointer hover:bg-bg-primary transition-colors"
                role="button"
                tabIndex={0}
                onClick={() => selectComponent(comp.id)}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); selectComponent(comp.id); } }}
              >
                <div className="flex-1 min-w-0">
                  <span className="text-xs text-text-primary">{comp.name}</span>
                </div>
                {comp.priceSek !== null && (
                  <span className="text-[10px] text-text-muted shrink-0">{comp.priceSek.toLocaleString()} SEK</span>
                )}
                <span className={`w-2 h-2 rounded-full shrink-0 ${comp.owned ? 'bg-green-500' : 'bg-gray-400'}`} title={comp.owned ? 'Owned' : 'Not owned'} />
                <button
                  className="bg-transparent border-none text-text-faint text-lg px-1 leading-none hover:text-status-red-text transition-colors shrink-0"
                  aria-label={`Remove ${comp.name} from this system`}
                  onClick={(e) => { e.stopPropagation(); unassignComponent(comp.id, deviceId); }}
                >×</button>
              </div>
            ))}
          </div>
        </div>
      ))}

      {/* Totals */}
      {assignedComponents.length > 0 && totalCost > 0 && (
        <div className="flex flex-col gap-1 px-3 py-2.5 bg-bg-secondary rounded-lg mb-4 text-[11px]">
          <div className="flex justify-between">
            <span className="text-text-muted">Total</span>
            <span className="text-text-primary font-medium">{totalCost.toLocaleString()} SEK</span>
          </div>
          <div className="flex justify-between">
            <span className="text-text-muted">Owned</span>
            <span className="text-status-green-text font-medium">{ownedCost.toLocaleString()} SEK</span>
          </div>
          {remaining > 0 && (
            <div className="flex justify-between">
              <span className="text-text-muted">Remaining</span>
              <span className="text-status-amber-text font-medium">{remaining.toLocaleString()} SEK</span>
            </div>
          )}
        </div>
      )}

      {/* Assign component */}
      {unassignedComponents.length > 0 && (
        <>
          <button className="w-full py-2 mb-5 bg-transparent border border-dashed border-border-dashed rounded-lg text-text-muted text-[11px] hover:border-accent hover:text-accent transition-colors" aria-expanded={showComponentAssigner} onClick={() => setShowComponentAssigner(!showComponentAssigner)}>+ Assign Component</button>
          {showComponentAssigner && (
            <div className="bg-bg-card border border-border-primary rounded-lg mb-5 -mt-4 shadow-md overflow-hidden" role="listbox" aria-label="Available components">
              {unassignedComponents.map((comp) => (
                <div key={comp.id} role="option" tabIndex={0} aria-selected={false} className="px-3 py-2.5 text-xs cursor-pointer border-b border-border-secondary last:border-b-0 hover:bg-bg-secondary hover:text-accent transition-colors flex items-center justify-between" onClick={() => { assignComponent(comp.id, deviceId); setShowComponentAssigner(false); }} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); assignComponent(comp.id, deviceId); setShowComponentAssigner(false); } }}>
                  <span>{comp.name}</span>
                  <span className="text-[10px] text-text-muted">{comp.type}</span>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* Assigned Games */}
      <div className="text-[10px] uppercase tracking-widest text-text-muted mb-2">Assigned Games</div>
      <div className="flex flex-col gap-1.5 mb-3">
        {assignedGames.length === 0 && <p className="text-text-muted text-xs">No games assigned</p>}
        {assignedGames.map((game) => (
          <div key={game.id} className="flex items-center gap-2.5 px-3 py-2 bg-bg-secondary rounded-lg">
            <div className="w-9 h-12 rounded-md shrink-0 overflow-hidden" style={{ background: game.coverArt ? `url(${game.coverArt}) center/cover` : 'linear-gradient(135deg, #1a0a2e, #0a1a3a, #4a2a0a)' }} />
            <div className="flex-1">
              <div className="text-xs font-semibold">{game.name}</div>
              <div className="text-[10px] text-text-muted">{game.resolution}{game.storageGb ? ` · ${game.storageGb}GB` : ''}</div>
            </div>
            <button className="bg-transparent border-none text-text-faint text-lg px-1 leading-none hover:text-status-red-text transition-colors" aria-label={`Remove ${game.name} from this system`} onClick={() => unassignGame(game.id, deviceId)}>×</button>
          </div>
        ))}
      </div>

      {unassignedGames.length > 0 && (
        <>
          <button className="w-full py-2 bg-transparent border border-dashed border-border-dashed rounded-lg text-text-muted text-[11px] hover:border-accent hover:text-accent transition-colors" aria-expanded={showGameAssigner} onClick={() => setShowGameAssigner(!showGameAssigner)}>+ Assign Game</button>
          {showGameAssigner && (
            <div className="bg-bg-card border border-border-primary rounded-lg mt-1.5 shadow-md overflow-hidden" role="listbox" aria-label="Available games">
              {unassignedGames.map((game) => (
                <div key={game.id} role="option" tabIndex={0} aria-selected={false} className="px-3 py-2.5 text-xs cursor-pointer border-b border-border-secondary last:border-b-0 hover:bg-bg-secondary hover:text-accent transition-colors" onClick={() => { assignGame(game.id, deviceId); setShowGameAssigner(false); }} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); assignGame(game.id, deviceId); setShowGameAssigner(false); } }}>{game.name}</div>
              ))}
            </div>
          )}
        </>
      )}

      {device.system.peripherals.length > 0 && (
        <>
          <div className="text-[10px] uppercase tracking-widest text-text-muted mb-2 mt-5">Peripherals</div>
          <div className="flex flex-col gap-1.5">
            {device.system.peripherals.map((p, i) => (
              <div key={i} className="flex items-center px-3 py-2 bg-bg-secondary rounded-lg"><span className="text-xs text-text-primary">{p}</span></div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add src/components/Detail/SystemTab.tsx
git commit -m "feat: replace fixed component rows with catalog-assigned components

Show assigned components grouped by type with price and owned indicator.
Add totals section and assign-component picker."
```

---

### Task 5: Update DetailSheet (Remove Budget Tab, Fix System Shape)

**Files:**
- Modify: `src/components/Detail/DetailSheet.tsx`
- Delete: `src/components/Detail/BudgetTab.tsx`

- [ ] **Step 1: Update DetailSheet**

In `DetailSheet.tsx`, make these changes:

1. Remove the `BudgetTab` import (line 5).
2. Change `TabId` type from `'device' | 'system' | 'budget'` to `'device' | 'system'`.
3. In the `tabs` array, remove the budget tab entry `{ id: 'budget', label: 'Budget', show: !creatingDevice && isSystem }`.
4. In `handleSave` (the create and edit system shape), replace the old system object:

Old (lines 100-101):
```ts
{ user: '', status: 'planning', components: { cpu: null, gpu: null, motherboard: null, ram: null, psu: null, cooler: null, storage: null }, peripherals: [], budget: null, spent: null, budgetItems: [] }
```

New:
```ts
{ user: '', status: 'planning' as const, peripherals: [] }
```

This appears twice in the file (line 100 and line 119-125). Replace both.

5. Remove the budget tab panel render (line 293):
```tsx
{!creatingDevice && isSystem && activeTab === 'budget' && selectedDeviceId && <div id="tabpanel-budget" role="tabpanel" aria-labelledby="tab-budget"><BudgetTab deviceId={selectedDeviceId} /></div>}
```

- [ ] **Step 2: Delete BudgetTab.tsx**

```bash
rm src/components/Detail/BudgetTab.tsx
```

- [ ] **Step 3: Verify TypeScript compiles**

Run: `cd rack-manager && npx tsc --noEmit 2>&1 | head -20`
Expected: No errors in Detail components. Remaining errors should only be in files we haven't touched yet (if any).

- [ ] **Step 4: Commit**

```bash
git add src/components/Detail/DetailSheet.tsx
git rm src/components/Detail/BudgetTab.tsx
git commit -m "refactor: remove Budget tab and old system shape from DetailSheet

Budget tab replaced by component catalog. System creation uses
slimmed-down SystemInfo without components/budget/spent/budgetItems."
```

---

### Task 6: Create ComponentCard

**Files:**
- Create: `src/components/Components/ComponentCard.tsx`

- [ ] **Step 1: Create the directory and component**

```bash
mkdir -p rack-manager/src/components/Components
```

Write `src/components/Components/ComponentCard.tsx`:

```tsx
import type { Component } from '../../types';

interface Props {
  component: Component;
  onClick: () => void;
}

export function ComponentCard({ component, onClick }: Props) {
  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onClick();
    }
  }

  return (
    <div
      className="flex items-center gap-3 px-3 py-2.5 bg-bg-secondary rounded-lg cursor-pointer transition-colors hover:bg-bg-primary"
      onClick={onClick}
      onKeyDown={handleKeyDown}
      role="button"
      tabIndex={0}
      aria-label={`View ${component.name}`}
    >
      <span className={`w-2 h-2 rounded-full shrink-0 ${component.owned ? 'bg-green-500' : 'bg-gray-400'}`} />
      <div className="flex-1 min-w-0">
        <div className="text-xs font-medium text-text-primary truncate">{component.name}</div>
        <div className="text-[10px] text-text-muted">{component.type}</div>
      </div>
      {component.priceSek !== null && (
        <span className="text-[11px] text-text-muted shrink-0">{component.priceSek.toLocaleString()} SEK</span>
      )}
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add src/components/Components/ComponentCard.tsx
git commit -m "feat: add ComponentCard for component catalog list view"
```

---

### Task 7: Create ComponentsView

**Files:**
- Create: `src/components/Components/ComponentsView.tsx`

- [ ] **Step 1: Write ComponentsView**

```tsx
import { ScrollArea } from 'radix-ui';
import { useStore } from '../../store/store';
import { ComponentCard } from './ComponentCard';

export function ComponentsView() {
  const { components } = useStore();
  const selectComponent = useStore((s) => s.selectComponent);
  const startCreatingComponent = useStore((s) => s.startCreatingComponent);
  const componentList = Object.values(components);

  // Group by type
  const grouped: Record<string, typeof componentList> = {};
  for (const comp of componentList) {
    const type = comp.type || 'Other';
    if (!grouped[type]) grouped[type] = [];
    grouped[type].push(comp);
  }
  const sortedTypes = Object.keys(grouped).sort();

  // Totals
  const totalCost = componentList.reduce((sum, c) => sum + (c.priceSek || 0), 0);
  const ownedCost = componentList.filter((c) => c.owned).reduce((sum, c) => sum + (c.priceSek || 0), 0);
  const remaining = totalCost - ownedCost;

  return (
    <ScrollArea.Root className="flex-1 min-h-0">
      <ScrollArea.Viewport className="h-full w-full">
        <div className="p-5 pb-20">
          <div className="flex justify-between items-center mb-4">
            <span className="text-[10px] uppercase tracking-widest text-text-muted">{componentList.length} Components</span>
            <button className="px-4 py-1.5 bg-accent border-none rounded-full text-white text-[11px] font-semibold hover:opacity-90 transition-opacity" onClick={() => startCreatingComponent()}>+ Add Component</button>
          </div>

          {/* Totals bar */}
          {totalCost > 0 && (
            <div className="flex gap-4 mb-5 px-3 py-2.5 bg-bg-secondary rounded-lg text-[11px]">
              <div>
                <span className="text-text-muted">Total </span>
                <span className="text-text-primary font-medium">{totalCost.toLocaleString()} SEK</span>
              </div>
              <div>
                <span className="text-text-muted">Owned </span>
                <span className="text-status-green-text font-medium">{ownedCost.toLocaleString()} SEK</span>
              </div>
              {remaining > 0 && (
                <div>
                  <span className="text-text-muted">Remaining </span>
                  <span className="text-status-amber-text font-medium">{remaining.toLocaleString()} SEK</span>
                </div>
              )}
            </div>
          )}

          {sortedTypes.map((type) => (
            <div key={type} className="mb-4">
              <div className="text-[10px] uppercase tracking-widest text-text-muted mb-2">{type}</div>
              <div className="flex flex-col gap-1.5">
                {grouped[type].map((comp) => (
                  <ComponentCard key={comp.id} component={comp} onClick={() => selectComponent(comp.id)} />
                ))}
              </div>
            </div>
          ))}

          {componentList.length === 0 && (
            <p className="text-text-muted text-xs text-center mt-8">No components yet. Add your first component to start tracking hardware.</p>
          )}
        </div>
      </ScrollArea.Viewport>
      <ScrollArea.Scrollbar orientation="vertical" className="flex touch-none select-none p-0.5 transition-colors w-2.5 hover:bg-bg-secondary">
        <ScrollArea.Thumb className="relative flex-1 rounded-full bg-border-primary" />
      </ScrollArea.Scrollbar>
    </ScrollArea.Root>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add src/components/Components/ComponentsView.tsx
git commit -m "feat: add ComponentsView with grouped list and cost totals"
```

---

### Task 8: Create ComponentDetailSheet

**Files:**
- Create: `src/components/Components/ComponentDetailSheet.tsx`

- [ ] **Step 1: Write ComponentDetailSheet**

This mirrors `GameDetailSheet` -- a slide-in panel for viewing/editing/creating components, with system assignment.

```tsx
import { useState, useEffect } from 'react';
import { ScrollArea } from 'radix-ui';
import { useStore } from '../../store/store';

export function ComponentDetailSheet({ suppressAnimation }: { suppressAnimation?: boolean }) {
  const selectedComponentId = useStore((s) => s.selectedComponentId);
  const selectComponent = useStore((s) => s.selectComponent);
  const creatingComponent = useStore((s) => s.creatingComponent);
  const stopCreating = useStore((s) => s.stopCreating);
  const components = useStore((s) => s.components);
  const devices = useStore((s) => s.devices);
  const { addComponent, updateComponent, removeComponent, assignComponent, unassignComponent } = useStore();

  const component = selectedComponentId ? components[selectedComponentId] : null;
  const isOpen = !!selectedComponentId || creatingComponent;

  const [editing, setEditing] = useState(false);
  const [name, setName] = useState('');
  const [type, setType] = useState('');
  const [priceSek, setPriceSek] = useState('');
  const [owned, setOwned] = useState(false);
  const [showAssigner, setShowAssigner] = useState(false);

  // Collect existing types for autocomplete
  const existingTypes = [...new Set(Object.values(components).map((c) => c.type).filter(Boolean))].sort();

  useEffect(() => {
    if (selectedComponentId) {
      const c = components[selectedComponentId];
      if (c) {
        setName(c.name);
        setType(c.type);
        setPriceSek(c.priceSek?.toString() || '');
        setOwned(c.owned);
        setEditing(false);
        setShowAssigner(false);
      }
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedComponentId]);

  useEffect(() => {
    if (creatingComponent) {
      setName('');
      setType('');
      setPriceSek('');
      setOwned(false);
      setEditing(true);
      setShowAssigner(false);
    }
  }, [creatingComponent]);

  function handleSave() {
    if (!name.trim()) return;

    const componentData = {
      name: name.trim(),
      type: type.trim() || 'Other',
      priceSek: priceSek ? parseInt(priceSek, 10) : null,
      owned,
    };

    if (creatingComponent) {
      const id = `comp-${Date.now()}`;
      addComponent({ id, systemIds: [], ...componentData });
      stopCreating();
      selectComponent(id);
      return;
    }

    if (!component) return;
    updateComponent(component.id, componentData);
    setEditing(false);
  }

  function handleDelete() {
    if (component && confirm(`Remove "${component.name}" from the catalog?`)) {
      removeComponent(component.id);
      selectComponent(null);
    }
  }

  function handleClose() {
    if (creatingComponent) {
      stopCreating();
    } else {
      selectComponent(null);
    }
  }

  const assignedSystems = component
    ? component.systemIds.map((id) => devices[id]).filter(Boolean)
    : [];

  const allSystems = Object.values(devices).filter((d) => d.type === 'system');
  const unassignedSystems = component
    ? allSystems.filter((d) => !component.systemIds.includes(d.id))
    : allSystems;

  const inputCls = "w-full px-2.5 py-1.5 bg-bg-input border border-border-primary rounded-lg text-text-primary text-[12px] focus:outline-none focus:border-accent";
  const labelCls = "block text-[10px] uppercase tracking-wide text-text-muted mb-0.5";

  const panelTitle = creatingComponent ? 'Add Component' : (component?.name || 'Component Details');

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/40 z-50 md:hidden animate-fade-in"
          onClick={handleClose}
        />
      )}
      <div
        className={`fixed z-50 inset-x-0 bottom-0 h-[85vh] rounded-t-2xl md:inset-y-0 md:right-0 md:left-auto md:bottom-auto md:w-110 md:h-full md:rounded-none bg-bg-card md:shadow-[-4px_0_24px_rgba(0,0,0,0.15)] md:border-l md:border-border-primary flex flex-col ${
          suppressAnimation
            ? isOpen ? '' : 'hidden'
            : isOpen
              ? 'animate-slide-up md:animate-slide-in-right'
              : 'translate-y-full md:translate-y-0 md:translate-x-full'
        } ${!isOpen && !suppressAnimation ? 'pointer-events-none' : ''}`}
        role="complementary"
        aria-label={panelTitle}
      >
        {isOpen && (
          <>
            <div className="flex items-center justify-center px-4 pt-3 pb-2 shrink-0 relative md:hidden">
              <div className="w-9 h-1 rounded-full bg-text-faint" />
            </div>

            <div className="hidden md:flex items-center justify-between px-5 h-14 shrink-0 border-b border-border-secondary">
              <div>
                <span className="text-sm font-semibold text-text-primary">{panelTitle}</span>
                {component && (
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <span className="text-[11px] text-text-muted">{component.type}</span>
                    <span className={`w-2 h-2 rounded-full ${component.owned ? 'bg-green-500' : 'bg-gray-400'}`} />
                  </div>
                )}
              </div>
              <button type="button" aria-label="Close component details" className="w-8 h-8 text-text-muted text-lg flex items-center justify-center rounded-lg hover:text-text-primary hover:bg-bg-secondary transition-colors" onClick={handleClose}>x</button>
            </div>

            <button type="button" aria-label="Close component details" className="md:hidden absolute top-1.5 right-3 w-9 h-9 text-text-muted text-xl flex items-center justify-center z-10 hover:text-text-primary transition-colors" onClick={handleClose}>x</button>

            <ScrollArea.Root className="flex-1 min-h-0">
              <ScrollArea.Viewport className="h-full w-full">
                <div className="p-5">
                  {editing ? (
                    <div className="space-y-3">
                      <div><label className={labelCls}>Name</label><input value={name} onChange={(e) => setName(e.target.value)} autoFocus className={inputCls} placeholder="e.g. ASUS TUF RTX 3070" /></div>
                      <div>
                        <label className={labelCls}>Type</label>
                        <input value={type} onChange={(e) => setType(e.target.value)} className={inputCls} list="component-types" placeholder="e.g. GPU, CPU, RAM" />
                        <datalist id="component-types">
                          {existingTypes.map((t) => <option key={t} value={t} />)}
                        </datalist>
                      </div>
                      <div><label className={labelCls}>Price (SEK)</label><input type="number" value={priceSek} onChange={(e) => setPriceSek(e.target.value)} className={inputCls} placeholder="Optional" /></div>
                      <div className="flex items-center gap-2">
                        <input type="checkbox" id="comp-owned" checked={owned} onChange={(e) => setOwned(e.target.checked)} className="accent-accent" />
                        <label htmlFor="comp-owned" className="text-xs text-text-primary cursor-pointer">Owned</label>
                      </div>
                      <div className="flex gap-2 justify-end pt-2">
                        {creatingComponent ? (
                          <button type="button" className="px-4 py-1.5 rounded-full text-[11px] font-medium border border-border-primary bg-button-bg text-button-text hover:border-text-muted transition-colors" onClick={handleClose}>Cancel</button>
                        ) : (
                          <button type="button" className="px-4 py-1.5 rounded-full text-[11px] font-medium border border-border-primary bg-button-bg text-button-text hover:border-text-muted transition-colors" onClick={() => setEditing(false)}>Cancel</button>
                        )}
                        <button type="button" className="px-4 py-1.5 rounded-full text-[11px] font-medium bg-accent border-none text-white hover:opacity-90 transition-opacity" onClick={handleSave}>{creatingComponent ? 'Add' : 'Save'}</button>
                      </div>
                    </div>
                  ) : component ? (
                    <div className="space-y-4">
                      <div className="space-y-1.5">
                        <div className="flex justify-between px-3 py-2 bg-bg-secondary rounded-lg">
                          <span className="text-[11px] text-text-muted">Name</span>
                          <span className="text-[11px] text-text-primary font-medium">{component.name}</span>
                        </div>
                        <div className="flex justify-between px-3 py-2 bg-bg-secondary rounded-lg">
                          <span className="text-[11px] text-text-muted">Type</span>
                          <span className="text-[11px] text-text-primary font-medium">{component.type}</span>
                        </div>
                        <div className="flex justify-between px-3 py-2 bg-bg-secondary rounded-lg">
                          <span className="text-[11px] text-text-muted">Price</span>
                          <span className="text-[11px] text-text-primary font-medium">{component.priceSek !== null ? `${component.priceSek.toLocaleString()} SEK` : '—'}</span>
                        </div>
                        <div className="flex justify-between px-3 py-2 bg-bg-secondary rounded-lg">
                          <span className="text-[11px] text-text-muted">Owned</span>
                          <span className={`text-[11px] font-medium ${component.owned ? 'text-status-green-text' : 'text-text-muted'}`}>{component.owned ? 'Yes' : 'No'}</span>
                        </div>
                      </div>

                      {/* Assigned systems */}
                      {assignedSystems.length > 0 && (
                        <div>
                          <div className="text-[10px] uppercase tracking-widest text-text-muted mb-2">Assigned Systems</div>
                          <div className="space-y-1.5">
                            {assignedSystems.map((device) => (
                              <div key={device.id} className="flex items-center justify-between px-3 py-2 bg-bg-secondary rounded-lg">
                                <div>
                                  <span className="text-xs font-medium text-text-primary">{device.name}</span>
                                  {device.system && (
                                    <span className={`ml-2 px-1.5 py-0.5 rounded-full text-[9px] font-medium ${
                                      device.system.status === 'active' ? 'bg-status-green-bg text-status-green-text' :
                                      device.system.status === 'planning' ? 'bg-status-amber-bg text-status-amber-text' :
                                      'bg-status-grey-bg text-status-grey-text'
                                    }`}>{device.system.status}</span>
                                  )}
                                </div>
                                <button
                                  className="bg-transparent border-none text-text-faint text-lg px-1 leading-none hover:text-status-red-text transition-colors"
                                  aria-label={`Remove from ${device.name}`}
                                  onClick={() => unassignComponent(component.id, device.id)}
                                >x</button>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Assign to system */}
                      {unassignedSystems.length > 0 && (
                        <>
                          <button className="w-full py-2 bg-transparent border border-dashed border-border-dashed rounded-lg text-text-muted text-[11px] hover:border-accent hover:text-accent transition-colors" aria-expanded={showAssigner} onClick={() => setShowAssigner(!showAssigner)}>+ Assign to System</button>
                          {showAssigner && (
                            <div className="bg-bg-card border border-border-primary rounded-lg mt-1.5 shadow-md overflow-hidden" role="listbox" aria-label="Available systems">
                              {unassignedSystems.map((device) => (
                                <div key={device.id} role="option" tabIndex={0} aria-selected={false} className="px-3 py-2.5 text-xs cursor-pointer border-b border-border-secondary last:border-b-0 hover:bg-bg-secondary hover:text-accent transition-colors" onClick={() => { assignComponent(component.id, device.id); setShowAssigner(false); }} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); assignComponent(component.id, device.id); setShowAssigner(false); } }}>{device.name}</div>
                              ))}
                            </div>
                          )}
                        </>
                      )}

                      <div className="flex gap-2 pt-2">
                        <button type="button" className="px-4 py-1.5 rounded-full text-[11px] font-medium border border-status-red-text text-status-red-text hover:bg-status-red-bg transition-colors" onClick={handleDelete}>Delete</button>
                        <div className="flex-1" />
                        <button type="button" className="px-4 py-1.5 rounded-full text-[11px] font-medium border border-border-primary bg-button-bg text-button-text hover:border-text-muted transition-colors" onClick={() => setEditing(true)}>Edit</button>
                      </div>
                    </div>
                  ) : null}
                </div>
              </ScrollArea.Viewport>
              <ScrollArea.Scrollbar orientation="vertical" className="flex touch-none select-none p-0.5 transition-colors w-2.5 hover:bg-bg-secondary">
                <ScrollArea.Thumb className="relative flex-1 rounded-full bg-border-primary" />
              </ScrollArea.Scrollbar>
            </ScrollArea.Root>
          </>
        )}
      </div>
    </>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add src/components/Components/ComponentDetailSheet.tsx
git commit -m "feat: add ComponentDetailSheet for component CRUD and system assignment"
```

---

### Task 9: Update App and Sidebar

**Files:**
- Modify: `src/components/App.tsx`
- Modify: `src/components/Sidebar.tsx`

- [ ] **Step 1: Add Components tab to Sidebar**

In `Sidebar.tsx`, add a third `Tabs.Trigger` after the "games" trigger (before the spacer div). Use a circuit-board/chip style icon:

```tsx
<Tabs.Trigger
  value="components"
  className="group flex flex-col items-center gap-0.5 p-2 rounded-[10px] w-12 text-sidebar-icon-inactive data-[state=active]:bg-sidebar-active-bg data-[state=active]:text-sidebar-icon-active hover:text-sidebar-icon-active transition-colors"
>
  <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
    <rect x="5" y="5" width="10" height="10" rx="1" />
    <line x1="8" y1="2" x2="8" y2="5" />
    <line x1="12" y1="2" x2="12" y2="5" />
    <line x1="8" y1="15" x2="8" y2="18" />
    <line x1="12" y1="15" x2="12" y2="18" />
    <line x1="2" y1="8" x2="5" y2="8" />
    <line x1="2" y1="12" x2="5" y2="12" />
    <line x1="15" y1="8" x2="18" y2="8" />
    <line x1="15" y1="12" x2="18" y2="12" />
  </svg>
  <span className="text-[9px] font-medium leading-none">Parts</span>
</Tabs.Trigger>
```

- [ ] **Step 2: Update App.tsx**

Add imports at the top:

```ts
import { ComponentsView } from './Components/ComponentsView';
import { ComponentDetailSheet } from './Components/ComponentDetailSheet';
```

Add `selectComponent` to the store destructuring in the `handleKeyDown` effect:

```ts
const selectComponent = useStore((s) => s.selectComponent);
```

In the `handleKeyDown` function, add `selectComponent(null)` alongside the other resets.

In the `handleViewChange` function, add `selectComponent(null)` alongside the other resets.

Add a new `Tabs.Content` for components after the games tab:

```tsx
<Tabs.Content value="components" className="flex-1 min-h-0 flex">
  <ComponentsView />
</Tabs.Content>
```

Add `<ComponentDetailSheet suppressAnimation={suppressAnimation} />` alongside the other detail sheets.

- [ ] **Step 3: Verify the app compiles and runs**

Run: `cd rack-manager && npx tsc --noEmit`
Expected: No TypeScript errors.

Run: `cd rack-manager && npm run dev`
Expected: App starts. New "Parts" icon appears in sidebar. Clicking it shows the components view. Existing systems should show their migrated components.

- [ ] **Step 4: Commit**

```bash
git add src/components/App.tsx src/components/Sidebar.tsx
git commit -m "feat: add Components view to sidebar and app layout

New 'Parts' tab in sidebar with chip icon. ComponentsView and
ComponentDetailSheet wired into the main app."
```

---

### Task 10: Verify Migration with Existing Data

**Files:** None (manual testing)

- [ ] **Step 1: Clear localStorage and verify migration runs**

Open the app in browser. Open DevTools console and run:
```js
localStorage.removeItem('rack-manager-data');
```
Reload the page.

- [ ] **Step 2: Verify migrated components**

Go to the Parts tab. Confirm these components were migrated from the existing data:

- Gaming PC: Intel i5-10500 (CPU), ASUS TUF RTX 3070 (GPU), 32GB DDR4 (RAM), Corsair RM850x 2024 (PSU), Noctua NH-D15 (Cooler), NVMe 1TB (Storage) -- all `owned: true` (system was active)
- Unraid Server: Intel i7-11700K (CPU), 32GB DDR4 (RAM), 40TB HDD (Storage) -- all `owned: true` (system was active)

- [ ] **Step 3: Verify system tab**

Click on "Gaming PC" in the rack. Go to the System tab. Confirm:
- Components section shows the migrated components grouped by type
- Each shows name, price (--), and green owned dot
- Totals section shows 0 SEK (no prices set yet)
- AggregatedRequirements still works (GPU/CPU/RAM compared against assigned games)

- [ ] **Step 4: Verify component detail sheet**

Go to Parts tab. Click a component. Confirm:
- Detail sheet opens with name, type, price, owned
- Edit button works
- Can set a price and toggle owned
- Can assign/unassign to systems

- [ ] **Step 5: Commit (no code changes -- just a verification checkpoint)**

No commit needed. If any issues found, fix and commit as a bugfix.
