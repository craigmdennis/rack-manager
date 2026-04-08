# Components Kanban Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the type-grouped grid on the Components page with a kanban board where each column is a system, cards are draggable between columns, and per-column cost summaries are shown.

**Architecture:** Data model simplifies `systemIds: string[]` to `systemId: string | null`. The ComponentsView is rewritten as a horizontal kanban using `@dnd-kit/react` (v6 API: `DragDropProvider`, `useDraggable`, `useDroppable`). Each column is a droppable zone; each card is draggable. Columns are ordered by rack slot position, with an "Unassigned" column last.

**Tech Stack:** React 19, TypeScript, Zustand 5, @dnd-kit/react (v6), Tailwind CSS 4, Radix UI ScrollArea

---

## File Map

| File | Action | Responsibility |
|------|--------|---------------|
| `src/types/index.ts` | Modify | Change `systemIds` to `systemId` on Component |
| `src/store/store.ts` | Modify | Update all component actions, migration, remove `assignComponent`/`unassignComponent`, add `moveComponent` |
| `src/data/initial-data.json` | Modify | Update component records to use `systemId` |
| `src/components/Components/ComponentsView.tsx` | Rewrite | Kanban board with DragDropProvider, global cost bar, column layout |
| `src/components/Components/KanbanColumn.tsx` | Create | Droppable column with header (name, status, costs), type-grouped card list, add button |
| `src/components/Components/ComponentCard.tsx` | Modify | Remove ownership dot/text, add drag support |
| `src/components/Components/ComponentDetailSheet.tsx` | Modify | Replace assign/unassign with single system select, remove ownership dot from header |
| `package.json` | Modify | Replace `@dnd-kit/core` with `@dnd-kit/react` |

---

### Task 1: Install @dnd-kit/react

**Files:**
- Modify: `package.json`

- [ ] **Step 1: Replace @dnd-kit/core with @dnd-kit/react**

```bash
cd /Users/craigmdennis/Documents/Computers/rack-manager && npm uninstall @dnd-kit/core && npm install @dnd-kit/react
```

- [ ] **Step 2: Verify installation**

```bash
cd /Users/craigmdennis/Documents/Computers/rack-manager && npm ls @dnd-kit/react
```

Expected: `@dnd-kit/react@<version>` listed without errors.

- [ ] **Step 3: Verify app still builds**

```bash
cd /Users/craigmdennis/Documents/Computers/rack-manager && npm run build
```

Expected: Build succeeds (dnd-kit is not imported anywhere yet).

- [ ] **Step 4: Commit**

```bash
git add package.json package-lock.json
git commit -m "deps: replace @dnd-kit/core with @dnd-kit/react"
```

---

### Task 2: Migrate Component type from systemIds to systemId

**Files:**
- Modify: `src/types/index.ts:4-11`
- Modify: `src/data/initial-data.json`

- [ ] **Step 1: Update the Component interface**

In `src/types/index.ts`, change the Component interface:

```typescript
export interface Component {
  id: string;
  name: string;
  type: string;
  priceSek: number | null;
  owned: boolean;
  systemId: string | null;
}
```

- [ ] **Step 2: Update initial-data.json**

Every component object in `src/data/initial-data.json` that has `"systemIds": ["some-id"]` becomes `"systemId": "some-id"`. Components with `"systemIds": []` become `"systemId": null`.

- [ ] **Step 3: Verify TypeScript catches all references**

```bash
cd /Users/craigmdennis/Documents/Computers/rack-manager && npx tsc --noEmit 2>&1 | head -40
```

Expected: Multiple type errors in `store.ts`, `ComponentsView.tsx`, `ComponentCard.tsx`, `ComponentDetailSheet.tsx` referencing `systemIds`. These will be fixed in subsequent tasks.

- [ ] **Step 4: Commit**

```bash
git add src/types/index.ts src/data/initial-data.json
git commit -m "refactor: change Component.systemIds to systemId"
```

---

### Task 3: Update store for systemId model

**Files:**
- Modify: `src/store/store.ts`

This is the largest single task. It updates migration, all component CRUD actions, and device removal cleanup.

- [ ] **Step 1: Update migrateData to handle both old component formats and systemIds->systemId**

Add a second migration pass to `migrateData()` in `src/store/store.ts`. After the existing migration that converts old `system.components` objects, add conversion of `systemIds` arrays to `systemId`:

```typescript
function migrateData(data: AppData): AppData {
  // --- Existing migration code (lines 13-62) stays unchanged ---
  // After the existing migration, convert systemIds -> systemId
  const components: Record<string, Component> = {};
  const sourceComponents = data.components || {};
  let needsSystemIdMigration = false;

  for (const comp of Object.values(sourceComponents)) {
    const raw = comp as Record<string, unknown>;
    if ('systemIds' in raw && Array.isArray(raw.systemIds)) {
      needsSystemIdMigration = true;
      break;
    }
  }

  if (needsSystemIdMigration) {
    for (const [id, comp] of Object.entries(sourceComponents)) {
      const raw = comp as Record<string, unknown>;
      const systemIds = (raw.systemIds as string[]) || [];
      components[id] = {
        ...comp,
        systemId: systemIds.length > 0 ? systemIds[0] : null,
      };
      // Remove the old field
      delete (components[id] as Record<string, unknown>).systemIds;
    }
    return { ...data, components };
  }

  return data;
}
```

- [ ] **Step 2: Replace assignComponent and unassignComponent with moveComponent**

Remove `assignComponent` and `unassignComponent` from the store interface and implementation. Add `moveComponent`:

In the interface (around line 144):

```typescript
// Components
addComponent: (component: Component) => void;
updateComponent: (id: string, updates: Partial<Component>) => void;
removeComponent: (id: string) => void;
duplicateComponent: (id: string) => string | null;
moveComponent: (componentId: string, systemId: string | null) => void;
```

Implementation:

```typescript
moveComponent: (componentId, systemId) => {
  set((state) => {
    const component = state.components[componentId];
    if (!component || component.systemId === systemId) return state;
    const components = {
      ...state.components,
      [componentId]: { ...component, systemId },
    };
    const next = { ...state, components };
    saveData({ rack: next.rack, devices: next.devices, games: next.games, components: next.components });
    return next;
  });
},
```

- [ ] **Step 3: Update addComponent to use systemId**

The `addComponent` action stays the same (it already just spreads the component), but update `startCreatingComponent` to accept an optional `systemId`:

In the interface:

```typescript
startCreatingComponent: (systemId?: string) => void;
```

In the state, add a field to track the pre-selected system:

```typescript
creatingComponentSystemId: null as string | null,
```

Implementation:

```typescript
startCreatingComponent: (systemId?: string) => set({
  creatingComponent: true,
  creatingComponentSystemId: systemId ?? null,
  creatingDevice: false,
  creatingGame: false,
  creatingAtU: null,
  selectedDeviceId: null,
  selectedGameId: null,
  selectedComponentId: null,
}),
```

Update `stopCreating` to also clear this:

```typescript
stopCreating: () => set({ creatingDevice: false, creatingGame: false, creatingComponent: false, creatingAtU: null, creatingComponentSystemId: null }),
```

- [ ] **Step 4: Update removeDevice to clean up systemId references**

In `removeDevice` (around line 220-225), change the component cleanup from filtering `systemIds` to nulling `systemId`:

```typescript
const components = { ...state.components };
for (const [cid, comp] of Object.entries(components)) {
  if (comp.systemId === id) {
    components[cid] = { ...comp, systemId: null };
  }
}
```

- [ ] **Step 5: Update duplicateComponent to use systemId**

In `duplicateComponent` (around line 378):

```typescript
const clone: Component = {
  ...source,
  id: newId,
  name: `${source.name} (copy)`,
  systemId: null,
};
```

- [ ] **Step 6: Verify store compiles in isolation**

```bash
cd /Users/craigmdennis/Documents/Computers/rack-manager && npx tsc --noEmit 2>&1 | grep -c "error TS"
```

Expected: Errors only in Component view files (ComponentsView, ComponentCard, ComponentDetailSheet), not in store.ts.

- [ ] **Step 7: Commit**

```bash
git add src/store/store.ts
git commit -m "refactor: update store for systemId model and moveComponent action"
```

---

### Task 4: Update ComponentCard (remove ownership, add drag)

**Files:**
- Modify: `src/components/Components/ComponentCard.tsx`

- [ ] **Step 1: Rewrite ComponentCard**

Replace the entire file with a version that removes the ownership dot/text and adds `useDraggable` support:

```tsx
import type { Component } from '../../types';
import { useDraggable } from '@dnd-kit/react';
import { getComponentTypeIcon } from './component-icons';

interface Props {
  component: Component;
  onClick: () => void;
  onDuplicate: () => void;
}

export function ComponentCard({ component, onClick, onDuplicate }: Props) {
  const { ref, isDragging } = useDraggable({
    id: component.id,
    data: { component },
  });

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onClick();
    }
  }

  return (
    <div
      ref={ref}
      className={`flex flex-col gap-2 px-4 py-3.5 bg-bg-card border border-border-primary rounded-xl cursor-pointer transition-all hover:border-accent hover:shadow-sm ${
        isDragging ? 'opacity-50 scale-105 shadow-md' : ''
      }`}
      onClick={isDragging ? undefined : onClick}
      onKeyDown={handleKeyDown}
      role="button"
      tabIndex={0}
      aria-label={`View ${component.name}`}
    >
      <div className="flex items-center gap-2 text-text-muted">
        <span className="shrink-0">{getComponentTypeIcon(component.type)}</span>
        <span className="text-[10px] uppercase tracking-wide flex-1">{component.type}</span>
        <button
          className="shrink-0 w-5 h-5 flex items-center justify-center rounded text-text-faint hover:text-accent hover:bg-bg-secondary transition-colors"
          aria-label={`Duplicate ${component.name}`}
          onClick={(e) => { e.stopPropagation(); onDuplicate(); }}
        >
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="9" y="9" width="13" height="13" rx="2" />
            <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
          </svg>
        </button>
      </div>
      <div className="text-sm font-medium text-text-primary leading-snug">{component.name}</div>
      {component.priceSek !== null && (
        <div className="flex items-center justify-end pt-0.5">
          <span className="text-[11px] text-text-secondary font-medium">{component.priceSek.toLocaleString()} SEK</span>
        </div>
      )}
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add src/components/Components/ComponentCard.tsx
git commit -m "refactor: remove ownership display from ComponentCard, add drag support"
```

---

### Task 5: Create KanbanColumn component

**Files:**
- Create: `src/components/Components/KanbanColumn.tsx`

- [ ] **Step 1: Create KanbanColumn.tsx**

```tsx
import { useDroppable } from '@dnd-kit/react';
import type { Component, Device } from '../../types';
import { ComponentCard } from './ComponentCard';
import { getComponentTypeIcon } from './component-icons';

interface Props {
  columnId: string;
  title: string;
  status?: string;
  components: Component[];
  onSelectComponent: (id: string) => void;
  onDuplicateComponent: (id: string) => void;
  onAddComponent: () => void;
}

export function KanbanColumn({
  columnId,
  title,
  status,
  components,
  onSelectComponent,
  onDuplicateComponent,
  onAddComponent,
}: Props) {
  const { ref, isDropTarget } = useDroppable({
    id: columnId,
    type: 'column',
  });

  // Group components by type
  const grouped: Record<string, Component[]> = {};
  for (const comp of components) {
    const type = comp.type || 'Other';
    if (!grouped[type]) grouped[type] = [];
    grouped[type].push(comp);
  }
  const sortedTypes = Object.keys(grouped).sort();

  // Sort components alphabetically within each type
  for (const type of sortedTypes) {
    grouped[type].sort((a, b) => a.name.localeCompare(b.name));
  }

  // Cost calculations
  const totalCost = components.reduce((sum, c) => sum + (c.priceSek || 0), 0);
  const unpurchasedCost = components
    .filter((c) => !c.owned)
    .reduce((sum, c) => sum + (c.priceSek || 0), 0);

  const statusClass = status === 'active'
    ? 'bg-status-green-bg text-status-green-text'
    : status === 'planning'
      ? 'bg-status-amber-bg text-status-amber-text'
      : status === 'retired'
        ? 'bg-status-grey-bg text-status-grey-text'
        : '';

  return (
    <div
      ref={ref}
      className={`flex flex-col w-60 shrink-0 bg-bg-secondary rounded-xl border transition-colors ${
        isDropTarget ? 'border-accent' : 'border-border-secondary'
      }`}
    >
      {/* Header */}
      <div className="px-3 pt-3 pb-2 space-y-1.5">
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold text-text-primary truncate">{title}</span>
          {status && (
            <span className={`px-1.5 py-0.5 rounded-full text-[9px] font-medium shrink-0 ${statusClass}`}>
              {status}
            </span>
          )}
          <span className="text-[10px] text-text-faint ml-auto shrink-0">{components.length}</span>
        </div>
        {totalCost > 0 && (
          <div className="flex gap-3 text-[10px]">
            <span>
              <span className="text-text-muted">Total </span>
              <span className="text-text-primary font-medium">{totalCost.toLocaleString()} SEK</span>
            </span>
            {unpurchasedCost > 0 && (
              <span>
                <span className="text-text-muted">Need </span>
                <span className="text-status-amber-text font-medium">{unpurchasedCost.toLocaleString()} SEK</span>
              </span>
            )}
          </div>
        )}
      </div>

      {/* Card list */}
      <div className="flex-1 overflow-y-auto px-2 pb-2 space-y-3 min-h-[100px]">
        {sortedTypes.map((type) => (
          <div key={type}>
            <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-widest text-text-muted mb-1.5 px-1">
              <span className="shrink-0">{getComponentTypeIcon(type)}</span>
              {type}
            </div>
            <div className="space-y-1.5">
              {grouped[type].map((comp) => (
                <ComponentCard
                  key={comp.id}
                  component={comp}
                  onClick={() => onSelectComponent(comp.id)}
                  onDuplicate={() => onDuplicateComponent(comp.id)}
                />
              ))}
            </div>
          </div>
        ))}
        {components.length === 0 && (
          <div className="flex items-center justify-center h-full text-[11px] text-text-faint">
            No components
          </div>
        )}
      </div>

      {/* Add button */}
      <div className="px-2 pb-2">
        <button
          className="w-full py-2 bg-transparent border border-dashed border-border-dashed rounded-lg text-text-muted text-[11px] hover:border-accent hover:text-accent transition-colors"
          onClick={onAddComponent}
        >
          + Add Component
        </button>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add src/components/Components/KanbanColumn.tsx
git commit -m "feat: add KanbanColumn component with droppable, costs, and type groups"
```

---

### Task 6: Rewrite ComponentsView as kanban board

**Files:**
- Modify: `src/components/Components/ComponentsView.tsx`

- [ ] **Step 1: Rewrite ComponentsView.tsx**

Replace the entire file:

```tsx
import { DragDropProvider } from '@dnd-kit/react';
import { useStore } from '../../store/store';
import { KanbanColumn } from './KanbanColumn';
import type { Component } from '../../types';

export function ComponentsView() {
  const components = useStore((s) => s.components);
  const devices = useStore((s) => s.devices);
  const rack = useStore((s) => s.rack);
  const selectComponent = useStore((s) => s.selectComponent);
  const startCreatingComponent = useStore((s) => s.startCreatingComponent);
  const duplicateComponent = useStore((s) => s.duplicateComponent);
  const moveComponent = useStore((s) => s.moveComponent);

  const allComponents = Object.values(components);

  // Get systems ordered by rack position (top to bottom = left to right)
  const systemDevices = rack.slots
    .map((slot) => devices[slot.deviceId])
    .filter((d) => d && d.type === 'system');

  // Build column data: components grouped by systemId
  const columnComponents: Record<string, Component[]> = { unassigned: [] };
  for (const device of systemDevices) {
    columnComponents[device.id] = [];
  }
  for (const comp of allComponents) {
    if (comp.systemId && columnComponents[comp.systemId]) {
      columnComponents[comp.systemId].push(comp);
    } else {
      columnComponents.unassigned.push(comp);
    }
  }

  // Global cost totals
  const totalCost = allComponents.reduce((sum, c) => sum + (c.priceSek || 0), 0);
  const unpurchasedCost = allComponents
    .filter((c) => !c.owned)
    .reduce((sum, c) => sum + (c.priceSek || 0), 0);

  function handleDragEnd(event: { canceled: boolean; operation: { source: { id: string } | null; target: { id: string } | null } }) {
    if (event.canceled) return;
    const { source, target } = event.operation;
    if (!source || !target) return;

    const componentId = String(source.id);
    const targetColumnId = String(target.id);
    const newSystemId = targetColumnId === 'unassigned' ? null : targetColumnId;

    moveComponent(componentId, newSystemId);
  }

  return (
    <div className="flex-1 min-h-0 flex flex-col">
      {/* Global cost bar */}
      {totalCost > 0 && (
        <div className="flex gap-4 mx-5 mt-5 mb-3 px-3 py-2.5 bg-bg-secondary rounded-lg text-[11px] shrink-0">
          <div>
            <span className="text-text-muted">Total </span>
            <span className="text-text-primary font-medium">{totalCost.toLocaleString()} SEK</span>
          </div>
          {unpurchasedCost > 0 && (
            <div>
              <span className="text-text-muted">Unpurchased </span>
              <span className="text-status-amber-text font-medium">{unpurchasedCost.toLocaleString()} SEK</span>
            </div>
          )}
        </div>
      )}

      {/* Kanban board */}
      <DragDropProvider onDragEnd={handleDragEnd}>
        <div className="flex-1 min-h-0 overflow-x-auto overflow-y-hidden px-5 pb-5">
          <div className="flex gap-3 h-full">
            {systemDevices.map((device) => (
              <KanbanColumn
                key={device.id}
                columnId={device.id}
                title={device.name}
                status={device.system?.status}
                components={columnComponents[device.id]}
                onSelectComponent={selectComponent}
                onDuplicateComponent={duplicateComponent}
                onAddComponent={() => startCreatingComponent(device.id)}
              />
            ))}
            <KanbanColumn
              columnId="unassigned"
              title="Unassigned"
              components={columnComponents.unassigned}
              onSelectComponent={selectComponent}
              onDuplicateComponent={duplicateComponent}
              onAddComponent={() => startCreatingComponent()}
            />
          </div>
        </div>
      </DragDropProvider>
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add src/components/Components/ComponentsView.tsx
git commit -m "feat: rewrite ComponentsView as kanban board with drag-and-drop"
```

---

### Task 7: Update ComponentDetailSheet for systemId model

**Files:**
- Modify: `src/components/Components/ComponentDetailSheet.tsx`

- [ ] **Step 1: Rewrite ComponentDetailSheet**

Key changes:
1. Remove `assignComponent` / `unassignComponent` imports, use `moveComponent` instead
2. Remove ownership dot from header
3. Replace multi-assign system section with single "System" select dropdown
4. Add `creatingComponentSystemId` from store to pre-select system on create
5. Keep the "Owned" checkbox in edit mode (for cost tracking)
6. Remove the "Owned" row from view mode display (it's just for cost math)

```tsx
import { useState, useEffect } from 'react';
import { ScrollArea } from 'radix-ui';
import { useStore } from '../../store/store';
import { getComponentTypeIcon } from './component-icons';
import { CloseIcon } from '../icons';

export function ComponentDetailSheet({ suppressAnimation }: { suppressAnimation?: boolean }) {
  const selectedComponentId = useStore((s) => s.selectedComponentId);
  const selectComponent = useStore((s) => s.selectComponent);
  const creatingComponent = useStore((s) => s.creatingComponent);
  const creatingComponentSystemId = useStore((s) => s.creatingComponentSystemId);
  const stopCreating = useStore((s) => s.stopCreating);
  const components = useStore((s) => s.components);
  const devices = useStore((s) => s.devices);
  const { addComponent, updateComponent, removeComponent, moveComponent } = useStore();

  const component = selectedComponentId ? components[selectedComponentId] : null;
  const isOpen = !!selectedComponentId || creatingComponent;

  const [editing, setEditing] = useState(false);
  const [name, setName] = useState('');
  const [type, setType] = useState('');
  const [priceSek, setPriceSek] = useState('');
  const [owned, setOwned] = useState(false);
  const [systemId, setSystemId] = useState<string | null>(null);

  const existingTypes = [...new Set(Object.values(components).map((c) => c.type).filter(Boolean))].sort();
  const allSystems = Object.values(devices).filter((d) => d.type === 'system');

  useEffect(() => {
    if (selectedComponentId) {
      const c = components[selectedComponentId];
      if (c) {
        setName(c.name);
        setType(c.type);
        setPriceSek(c.priceSek?.toString() || '');
        setOwned(c.owned);
        setSystemId(c.systemId);
        setEditing(false);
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
      setSystemId(creatingComponentSystemId);
      setEditing(true);
    }
  }, [creatingComponent, creatingComponentSystemId]);

  function handleSave() {
    if (!name.trim()) return;

    const componentData = {
      name: name.trim(),
      type: type.trim() || 'Other',
      priceSek: priceSek ? parseInt(priceSek, 10) : null,
      owned,
      systemId,
    };

    if (creatingComponent) {
      const id = `comp-${Date.now()}`;
      addComponent({ id, ...componentData });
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

  const assignedDevice = component?.systemId ? devices[component.systemId] : null;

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
                    <span className="text-text-muted">{getComponentTypeIcon(component.type)}</span>
                    <span className="text-[11px] text-text-muted">{component.type}</span>
                  </div>
                )}
              </div>
              <button type="button" aria-label="Close component details" className="w-8 h-8 text-text-muted flex items-center justify-center rounded-lg hover:text-text-primary hover:bg-bg-secondary transition-colors" onClick={handleClose}><CloseIcon /></button>
            </div>

            <button type="button" aria-label="Close component details" className="md:hidden absolute top-1.5 right-3 w-9 h-9 text-text-muted flex items-center justify-center z-10 hover:text-text-primary transition-colors" onClick={handleClose}><CloseIcon size={20} /></button>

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
                      <div>
                        <label className={labelCls}>System</label>
                        <select
                          value={systemId || ''}
                          onChange={(e) => setSystemId(e.target.value || null)}
                          className={inputCls}
                        >
                          <option value="">Unassigned</option>
                          {allSystems.map((d) => (
                            <option key={d.id} value={d.id}>{d.name}</option>
                          ))}
                        </select>
                      </div>
                      <div className="flex items-center gap-2">
                        <input type="checkbox" id="comp-owned" checked={owned} onChange={(e) => setOwned(e.target.checked)} className="accent-accent" />
                        <label htmlFor="comp-owned" className="text-xs text-text-primary cursor-pointer">Purchased</label>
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
                          <span className="text-[11px] text-text-primary font-medium">{component.priceSek !== null ? `${component.priceSek.toLocaleString()} SEK` : '---'}</span>
                        </div>
                        <div className="flex justify-between px-3 py-2 bg-bg-secondary rounded-lg">
                          <span className="text-[11px] text-text-muted">System</span>
                          <span className="text-[11px] text-text-primary font-medium">
                            {assignedDevice ? assignedDevice.name : 'Unassigned'}
                          </span>
                        </div>
                        <div className="flex justify-between px-3 py-2 bg-bg-secondary rounded-lg">
                          <span className="text-[11px] text-text-muted">Purchased</span>
                          <span className={`text-[11px] font-medium ${component.owned ? 'text-status-green-text' : 'text-status-amber-text'}`}>{component.owned ? 'Yes' : 'No'}</span>
                        </div>
                      </div>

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
git commit -m "refactor: update detail sheet for systemId model with single system select"
```

---

### Task 8: Build and verify

**Files:** None (verification only)

- [ ] **Step 1: Run TypeScript compiler**

```bash
cd /Users/craigmdennis/Documents/Computers/rack-manager && npx tsc --noEmit
```

Expected: No errors.

- [ ] **Step 2: Run build**

```bash
cd /Users/craigmdennis/Documents/Computers/rack-manager && npm run build
```

Expected: Build succeeds.

- [ ] **Step 3: Start dev server and manually verify**

```bash
cd /Users/craigmdennis/Documents/Computers/rack-manager && npm run dev
```

Verify in browser:
- Components tab shows kanban columns: Gaming PC, Unraid Server, Louise Gaming PC, Unassigned
- Column order matches rack order (top to bottom = left to right)
- Each column shows component cards grouped by type
- Per-column costs display correctly
- Global cost bar shows totals
- Clicking a card opens the detail sheet
- Detail sheet edit mode has System dropdown and Purchased checkbox
- Dragging a card between columns reassigns it
- "+ Add Component" in a column pre-selects that system

- [ ] **Step 4: Commit any type fixes if needed**

Only if step 1 or 2 revealed issues.

---

### Task 9: Update rack-data.json and update BUGS.md

**Files:**
- Modify: `data/rack-data.json`
- Modify: `rack-manager/BUGS.md`

- [ ] **Step 1: Update rack-data.json**

Convert all component entries from `systemIds` arrays to `systemId` values. For each component:
- `"systemIds": ["gaming-pc"]` becomes `"systemId": "gaming-pc"`
- `"systemIds": []` becomes `"systemId": null`

This is the server-side data file (separate from initial-data.json which was updated in Task 2). The migration in the store will handle this at runtime, but the file should be updated for consistency.

- [ ] **Step 2: Commit**

```bash
git add data/rack-data.json rack-manager/BUGS.md
git commit -m "data: migrate rack-data.json to systemId model"
```
