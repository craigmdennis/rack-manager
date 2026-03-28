# UI Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Restyle the Rack Manager app shell with a UniFi-inspired vertical sidebar, blue accent, floating cards, and pill tabs — without touching the rack core rendering.

**Architecture:** Replace `NavBar` with a `Sidebar` component, restructure `App.tsx` from vertical to horizontal layout, update all CSS theme tokens in `index.css`, then sweep through each component to apply the new card/pill/button styling.

**Tech Stack:** React, TypeScript, Tailwind CSS v4, Radix UI

---

### Task 1: Update CSS Theme Tokens

**Files:**
- Modify: `rack-manager/src/index.css`

This task updates every color token, adds sidebar-specific tokens, and shifts the palette from warm grey to cool blue-grey. No component changes yet — just the foundation.

- [ ] **Step 1: Update light theme tokens**

In `rack-manager/src/index.css`, replace the `:root, [data-theme='light']` block contents with:

```css
:root,
[data-theme='light'] {
  --bg-primary: #f0f2f7;
  --bg-secondary: #e8ebf0;
  --bg-card: #ffffff;
  --bg-rack: #d8d8d8;
  --bg-input: #ffffff;

  --text-primary: #1a1a2e;
  --text-secondary: #5a5d6b;
  --text-muted: #9ca3af;
  --text-faint: #b0b4bc;

  --border-primary: #d1d5e0;
  --border-secondary: #e4e7ed;
  --border-rack: #999999;
  --border-dashed: #c8ccd6;

  --accent: #006fff;
  --accent-glow: rgba(0, 111, 255, 0.25);

  --status-green-bg: #e8f5e9;
  --status-green-text: #2e7d32;
  --status-amber-bg: #fff8e1;
  --status-amber-text: #f57f17;
  --status-red-bg: #fce4ec;
  --status-red-text: #c62828;
  --status-grey-bg: #eceff1;
  --status-grey-text: #607d8b;

  --rack-rail-bg: #2a2a2a;
  --rack-hole-fill: #111111;

  --button-bg: #ffffff;
  --button-border: #d1d5e0;
  --button-text: #5a5d6b;

  --tab-bg: #e8ebf0;
  --tab-active-text: #ffffff;
  --tab-inactive-text: #9ca3af;

  --sidebar-bg: #ffffff;
  --sidebar-border: #e4e7ed;
  --sidebar-active-bg: #f0f2f7;
  --sidebar-icon-active: #006fff;
  --sidebar-icon-inactive: #9ca3af;

  --shadow-sm: 0 1px 3px rgba(0, 0, 0, 0.06);
  --shadow-md: 0 2px 8px rgba(0, 0, 0, 0.06);
}
```

- [ ] **Step 2: Update dark theme tokens**

Replace the `[data-theme='dark']` block contents with:

```css
[data-theme='dark'] {
  --bg-primary: #12141a;
  --bg-secondary: #181a22;
  --bg-card: #1e2028;
  --bg-rack: #1e1e1e;
  --bg-input: #252830;

  --text-primary: #e8eaed;
  --text-secondary: #9ca3af;
  --text-muted: #6b7080;
  --text-faint: #555a68;

  --border-primary: #2a2d36;
  --border-secondary: #252830;
  --border-rack: #555555;
  --border-dashed: #33363f;

  --accent: #006fff;
  --accent-glow: rgba(0, 111, 255, 0.25);

  --status-green-bg: rgba(46, 125, 50, 0.15);
  --status-green-text: #66bb6a;
  --status-amber-bg: rgba(245, 127, 23, 0.15);
  --status-amber-text: #ffa726;
  --status-red-bg: rgba(198, 40, 40, 0.15);
  --status-red-text: #ef5350;
  --status-grey-bg: rgba(96, 125, 139, 0.15);
  --status-grey-text: #90a4ae;

  --rack-rail-bg: #1a1a1a;
  --rack-hole-fill: #000000;

  --button-bg: #252830;
  --button-border: #33363f;
  --button-text: #9ca3af;

  --tab-bg: #252830;
  --tab-active-text: #ffffff;
  --tab-inactive-text: #6b7080;

  --sidebar-bg: #181a22;
  --sidebar-border: #252830;
  --sidebar-active-bg: rgba(0, 111, 255, 0.1);
  --sidebar-icon-active: #006fff;
  --sidebar-icon-inactive: #6b7080;

  --shadow-sm: 0 1px 3px rgba(0, 0, 0, 0.3);
  --shadow-md: 0 2px 8px rgba(0, 0, 0, 0.4);
}
```

- [ ] **Step 3: Add sidebar tokens to the @theme block**

Add these lines inside the `@theme { ... }` block:

```css
--color-sidebar-bg: var(--sidebar-bg);
--color-sidebar-border: var(--sidebar-border);
--color-sidebar-active-bg: var(--sidebar-active-bg);
--color-sidebar-icon-active: var(--sidebar-icon-active);
--color-sidebar-icon-inactive: var(--sidebar-icon-inactive);
```

- [ ] **Step 4: Remove the `.bg-accent.text-white` override**

Delete this block — blue on white has sufficient contrast:

```css
/* Override white text on accent backgrounds for contrast compliance */
.bg-accent.text-white {
  color: #000000 !important;
}
```

- [ ] **Step 5: Verify the app still renders**

Run: `cd rack-manager && npm run dev`

Open in browser — colours should be shifted to cool blue-grey, accent is now blue. No layout changes yet. The app should still function (rack, detail sheet, games view).

- [ ] **Step 6: Commit**

```bash
git add rack-manager/src/index.css
git commit -m "style: update theme tokens to cool blue-grey palette with blue accent"
```

---

### Task 2: Create Sidebar Component

**Files:**
- Create: `rack-manager/src/components/Sidebar.tsx`

This creates the new vertical sidebar with logo, nav items, and theme toggle. It uses Radix `Tabs.List` and `Tabs.Trigger` internally so it integrates with the existing `Tabs.Root` in `App.tsx`.

- [ ] **Step 1: Create `Sidebar.tsx`**

Create file `rack-manager/src/components/Sidebar.tsx`:

```tsx
import { Tabs } from 'radix-ui';
import { useStore } from '../store/store';

export function Sidebar() {
  const { theme, toggleTheme } = useStore();

  return (
    <div className="w-[60px] shrink-0 bg-sidebar-bg border-r border-sidebar-border flex flex-col items-center py-4 gap-1">
      {/* Logo */}
      <div className="w-8 h-8 bg-accent rounded-[10px] flex items-center justify-center mb-4">
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round">
          <rect x="3" y="1" width="10" height="14" rx="1.5" />
          <line x1="3" y1="5" x2="13" y2="5" />
          <line x1="3" y1="9" x2="13" y2="9" />
        </svg>
      </div>

      {/* Navigation */}
      <Tabs.List className="flex flex-col items-center gap-1">
        <Tabs.Trigger
          value="rack"
          className="group flex flex-col items-center gap-0.5 p-2 rounded-[10px] w-12 text-sidebar-icon-inactive data-[state=active]:bg-sidebar-active-bg data-[state=active]:text-sidebar-icon-active hover:text-sidebar-icon-active transition-colors"
        >
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
            <rect x="4" y="2" width="12" height="16" rx="1.5" />
            <line x1="4" y1="6" x2="16" y2="6" />
            <line x1="4" y1="10" x2="16" y2="10" />
            <line x1="4" y1="14" x2="16" y2="14" />
            <circle cx="7" cy="4" r="0.7" fill="currentColor" />
            <circle cx="7" cy="8" r="0.7" fill="currentColor" />
            <circle cx="7" cy="12" r="0.7" fill="currentColor" />
          </svg>
          <span className="text-[9px] font-semibold leading-none">Rack</span>
        </Tabs.Trigger>

        <Tabs.Trigger
          value="games"
          className="group flex flex-col items-center gap-0.5 p-2 rounded-[10px] w-12 text-sidebar-icon-inactive data-[state=active]:bg-sidebar-active-bg data-[state=active]:text-sidebar-icon-active hover:text-sidebar-icon-active transition-colors"
        >
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M6 10h2M7 9v2" />
            <circle cx="12" cy="9.5" r="0.7" fill="currentColor" />
            <circle cx="13.5" cy="11" r="0.7" fill="currentColor" />
            <path d="M3.5 7.5a3 3 0 0 1 3-3h7a3 3 0 0 1 3 3v2a5 5 0 0 1-5 5h-3a5 5 0 0 1-5-5z" />
          </svg>
          <span className="text-[9px] font-medium leading-none">Games</span>
        </Tabs.Trigger>
      </Tabs.List>

      {/* Spacer */}
      <div className="flex-1" />

      {/* Theme toggle */}
      <button
        className="flex items-center justify-center w-10 h-10 rounded-[10px] text-sidebar-icon-inactive hover:text-sidebar-icon-active hover:bg-sidebar-active-bg transition-colors"
        onClick={toggleTheme}
        aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
      >
        {theme === 'light' ? (
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="9" cy="9" r="4" />
            <line x1="9" y1="1" x2="9" y2="3" /><line x1="9" y1="15" x2="9" y2="17" />
            <line x1="1" y1="9" x2="3" y2="9" /><line x1="15" y1="9" x2="17" y2="9" />
            <line x1="3.34" y1="3.34" x2="4.75" y2="4.75" /><line x1="13.25" y1="13.25" x2="14.66" y2="14.66" />
            <line x1="3.34" y1="14.66" x2="4.75" y2="13.25" /><line x1="13.25" y1="4.75" x2="14.66" y2="3.34" />
          </svg>
        ) : (
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M16 11.37A7 7 0 1 1 6.63 2a5.5 5.5 0 0 0 9.37 9.37z" />
          </svg>
        )}
      </button>
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add rack-manager/src/components/Sidebar.tsx
git commit -m "feat: add Sidebar component with icon+label nav and theme toggle"
```

---

### Task 3: Restructure App Layout

**Files:**
- Modify: `rack-manager/src/components/App.tsx`
- Delete: `rack-manager/src/components/NavBar.tsx`

Replace the horizontal NavBar with the vertical Sidebar. Change the layout from `flex-col` (vertical) to `flex` (horizontal).

- [ ] **Step 1: Rewrite `App.tsx`**

Replace the entire contents of `rack-manager/src/components/App.tsx` with:

```tsx
import { useEffect } from 'react';
import { Tabs } from 'radix-ui';
import { useStore } from '../store/store';
import { Sidebar } from './Sidebar';
import { RackView } from './Rack/RackView';
import { GamesView } from './Games/GamesView';
import { DetailSheet } from './Detail/DetailSheet';

export function App() {
  const theme = useStore((s) => s.theme);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  return (
    <Tabs.Root defaultValue="rack" className="flex h-dvh overflow-hidden bg-bg-primary">
      <Sidebar />
      <div className="flex-1 min-w-0 flex flex-col">
        <Tabs.Content value="rack" className="flex-1 min-h-0 flex">
          <RackView />
        </Tabs.Content>
        <Tabs.Content value="games" className="flex-1 min-h-0 flex">
          <GamesView />
        </Tabs.Content>
      </div>
      <DetailSheet />
    </Tabs.Root>
  );
}
```

- [ ] **Step 2: Delete `NavBar.tsx`**

```bash
rm rack-manager/src/components/NavBar.tsx
```

- [ ] **Step 3: Move U-size editor into RackView header**

In `rack-manager/src/components/Rack/RackView.tsx`, add the U-size display inside the rack area. Add the state and store hook at the top of `RackView`:

After the existing imports, add `useState`:
```tsx
// Already imported: import { useState, useRef, useCallback, useEffect } from 'react';
```

Inside the `RackView` function, after the existing destructuring of `useStore()`, add:

```tsx
const setTotalU = useStore((s) => s.setTotalU);
const [editingU, setEditingU] = useState(false);
const [uInput, setUInput] = useState(String(rack.totalU));

function handleUSubmit() {
  const val = parseInt(uInput, 10);
  if (!isNaN(val) && val >= 1 && val <= 50) {
    setTotalU(val);
  } else {
    setUInput(String(rack.totalU));
  }
  setEditingU(false);
}
```

Then, inside the return JSX, replace the outer wrapping `div` (the one with `className="w-full max-w-125"`) to include a header row above the rack grid:

Replace:
```tsx
<div className="w-full max-w-125">
  <div
    className="grid border-y-2 border-rack-rail-bg rounded overflow-hidden"
```

With:
```tsx
<div className="w-full max-w-125">
  <div className="flex items-center justify-between mb-3">
    <span className="text-[13px] font-semibold text-text-primary">
      {editingU ? (
        <form className="inline-flex items-center gap-1" onSubmit={(e) => { e.preventDefault(); handleUSubmit(); }}>
          <input
            type="number"
            min="1"
            max="50"
            value={uInput}
            onChange={(e) => setUInput(e.target.value)}
            onBlur={handleUSubmit}
            autoFocus
            aria-label="Rack U size"
            className="w-10 px-1 py-0.5 bg-bg-input border border-accent rounded-md text-text-primary text-xs font-medium text-center focus:outline-2 focus:outline-accent focus:outline-offset-2 [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none [-moz-appearance:textfield]"
          />
          <span className="text-xs text-text-muted font-medium">U Rack</span>
        </form>
      ) : (
        <button
          type="button"
          className="text-[13px] font-semibold text-text-primary cursor-pointer border-b border-dashed border-text-faint hover:text-accent hover:border-accent bg-transparent p-0 focus:outline-2 focus:outline-accent focus:outline-offset-2"
          onClick={() => { setUInput(String(rack.totalU)); setEditingU(true); }}
          aria-label={`Rack size: ${rack.totalU}U. Click to edit`}
        >
          {rack.totalU}U Rack
        </button>
      )}
    </span>
  </div>
  <div
    className="grid border-y-2 border-rack-rail-bg rounded overflow-hidden"
```

- [ ] **Step 4: Verify the app renders with sidebar layout**

Run: `cd rack-manager && npm run dev`

Open in browser — should see a 60px sidebar on the left with Rack/Games icons, content area to the right. The rack and detail sheet should still work. Theme toggle should work from sidebar.

- [ ] **Step 5: Commit**

```bash
git add -A rack-manager/src/components/App.tsx rack-manager/src/components/Rack/RackView.tsx
git rm rack-manager/src/components/NavBar.tsx
git commit -m "feat: replace NavBar with vertical Sidebar, restructure to horizontal layout"
```

---

### Task 4: Restyle the Detail Sheet

**Files:**
- Modify: `rack-manager/src/components/Detail/DetailSheet.tsx`

Convert the detail panel to use floating card styling and pill tabs.

- [ ] **Step 1: Update DetailSheet styling and tabs**

Replace the entire contents of `rack-manager/src/components/Detail/DetailSheet.tsx` with:

```tsx
import { useState } from 'react';
import { Dialog, ScrollArea } from 'radix-ui';
import { useStore } from '../../store/store';
import { SystemTab } from './SystemTab';
import { BudgetTab } from './BudgetTab';

export function DetailSheet() {
  const selectedDeviceId = useStore((s) => s.selectedDeviceId);
  const selectDevice = useStore((s) => s.selectDevice);
  const devices = useStore((s) => s.devices);
  const [activeTab, setActiveTab] = useState<'system' | 'budget'>('system');

  const device = selectedDeviceId ? devices[selectedDeviceId] : null;
  const isSystem = device?.type === 'system';
  const isOpen = !!selectedDeviceId;

  return (
    <Dialog.Root open={isOpen} modal={false} onOpenChange={(open) => { if (!open) selectDevice(null); }}>
      <Dialog.Portal>
        {/* Mobile overlay — click to close */}
        {isOpen && (
          <div
            className="fixed inset-0 bg-black/40 z-50 md:hidden animate-fade-in"
            onClick={() => selectDevice(null)}
          />
        )}
        <Dialog.Content
          className="fixed z-50 inset-x-0 bottom-0 h-[85vh] rounded-t-2xl md:inset-y-0 md:right-0 md:left-auto md:bottom-auto md:w-[400px] md:h-full md:rounded-none bg-bg-card md:shadow-[-4px_0_24px_rgba(0,0,0,0.15)] md:border-l md:border-border-primary flex flex-col animate-slide-up md:animate-slide-in-right"
          onInteractOutside={(e) => {
            if (window.innerWidth >= 768) e.preventDefault();
          }}
        >
          <Dialog.Title className="sr-only">{device?.name || 'Device Details'}</Dialog.Title>

          {/* Mobile handle */}
          <div className="flex items-center justify-center px-4 pt-3 pb-2 shrink-0 relative md:hidden">
            <div className="w-9 h-1 rounded-full bg-text-faint" />
          </div>
          {/* Desktop header */}
          <div className="hidden md:flex items-center justify-between px-5 h-14 shrink-0 border-b border-border-secondary">
            <div>
              <span className="text-sm font-semibold text-text-primary">{device?.name || ''}</span>
              {device?.system && (
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${
                    device.system.status === 'active' ? 'bg-status-green-bg text-status-green-text' :
                    device.system.status === 'planning' ? 'bg-status-amber-bg text-status-amber-text' :
                    'bg-status-grey-bg text-status-grey-text'
                  }`}>{device.system.status}</span>
                  <span className="text-[11px] text-text-muted">{device.system.user}</span>
                </div>
              )}
            </div>
            <Dialog.Close aria-label="Close device details" className="w-8 h-8 text-text-muted text-lg flex items-center justify-center rounded-lg hover:text-text-primary hover:bg-bg-secondary transition-colors">×</Dialog.Close>
          </div>

          {/* Mobile close */}
          <Dialog.Close aria-label="Close device details" className="md:hidden absolute top-1.5 right-3 w-9 h-9 text-text-muted text-xl flex items-center justify-center z-10 hover:text-text-primary transition-colors">×</Dialog.Close>

          {/* Pill tab bar */}
          {isSystem && (
            <div className="flex gap-1.5 px-5 py-3 shrink-0" role="tablist" aria-label="Device details">
              <button
                id="tab-system"
                role="tab"
                aria-selected={activeTab === 'system'}
                aria-controls="tabpanel-system"
                className={`px-3.5 py-1.5 text-[11px] font-semibold rounded-full transition-colors ${
                  activeTab === 'system'
                    ? 'bg-accent text-tab-active'
                    : 'bg-tab-bg text-tab-inactive hover:text-text-secondary'
                }`}
                onClick={() => setActiveTab('system')}
              >
                System
              </button>
              <button
                id="tab-budget"
                role="tab"
                aria-selected={activeTab === 'budget'}
                aria-controls="tabpanel-budget"
                className={`px-3.5 py-1.5 text-[11px] font-semibold rounded-full transition-colors ${
                  activeTab === 'budget'
                    ? 'bg-accent text-tab-active'
                    : 'bg-tab-bg text-tab-inactive hover:text-text-secondary'
                }`}
                onClick={() => setActiveTab('budget')}
              >
                Budget
              </button>
            </div>
          )}

          {/* Scrollable content */}
          <ScrollArea.Root className="flex-1 min-h-0">
            <ScrollArea.Viewport className="h-full w-full">
              {selectedDeviceId && isSystem && activeTab === 'system' && <div id="tabpanel-system" role="tabpanel" aria-labelledby="tab-system"><SystemTab deviceId={selectedDeviceId} /></div>}
              {selectedDeviceId && isSystem && activeTab === 'budget' && <div id="tabpanel-budget" role="tabpanel" aria-labelledby="tab-budget"><BudgetTab deviceId={selectedDeviceId} /></div>}
            </ScrollArea.Viewport>
            <ScrollArea.Scrollbar orientation="vertical" className="flex touch-none select-none p-0.5 transition-colors w-2.5 hover:bg-bg-secondary">
              <ScrollArea.Thumb className="relative flex-1 rounded-full bg-border-primary" />
            </ScrollArea.Scrollbar>
          </ScrollArea.Root>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
```

- [ ] **Step 2: Verify detail sheet opens and tabs work**

Run the dev server, click a device in the rack, verify:
- Detail sheet slides in with the new header (name + status badge + user)
- Pill tabs are visible for system devices (blue filled active, neutral inactive)
- Both System and Budget tabs render content
- Close button works

- [ ] **Step 3: Commit**

```bash
git add rack-manager/src/components/Detail/DetailSheet.tsx
git commit -m "style: restyle DetailSheet with floating card, pill tabs, and improved header"
```

---

### Task 5: Restyle SystemTab Component Rows

**Files:**
- Modify: `rack-manager/src/components/Detail/SystemTab.tsx`

Update component key-value rows to use the new rounded card style with cool backgrounds. Remove the duplicate name/status header since it's now in DetailSheet.

- [ ] **Step 1: Update SystemTab**

Replace the entire contents of `rack-manager/src/components/Detail/SystemTab.tsx` with:

```tsx
import { useState } from 'react';
import { useStore } from '../../store/store';
import type { Components } from '../../types';
import { AggregatedRequirements } from './AggregatedRequirements';

interface Props {
  deviceId: string;
}

const COMPONENT_LABELS: { key: keyof Components; label: string }[] = [
  { key: 'cpu', label: 'CPU' }, { key: 'gpu', label: 'GPU' }, { key: 'motherboard', label: 'Motherboard' },
  { key: 'ram', label: 'RAM' }, { key: 'psu', label: 'PSU' }, { key: 'cooler', label: 'Cooler' }, { key: 'storage', label: 'Storage' },
];

export function SystemTab({ deviceId }: Props) {
  const { devices, games, updateDevice, unassignGame, assignGame } = useStore();
  const device = devices[deviceId];
  const [editingField, setEditingField] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');
  const [showAssigner, setShowAssigner] = useState(false);

  if (!device?.system) return <div className="flex-1 p-5"><p className="text-text-muted">Select a system to view details.</p></div>;

  const assignedGames = Object.values(games).filter((g) => g.systemIds.includes(deviceId));
  const unassignedGames = Object.values(games).filter((g) => !g.systemIds.includes(deviceId));

  function startEdit(key: string, currentValue: string | null) { setEditingField(key); setEditValue(currentValue || ''); }

  function saveEdit(key: keyof Components) {
    if (!device.system) return;
    const newComponents = { ...device.system.components, [key]: editValue.trim() || null };
    updateDevice(deviceId, { system: { ...device.system, components: newComponents } });
    setEditingField(null);
  }

  return (
    <div className="p-5">
      <AggregatedRequirements deviceId={deviceId} />

      <div className="text-[10px] uppercase tracking-widest text-text-muted mb-2">Components</div>
      <div className="flex flex-col gap-1.5 mb-5">
        {COMPONENT_LABELS.map(({ key, label }) => (
          <div key={key} className="flex justify-between items-center px-3 py-2 bg-bg-secondary rounded-lg cursor-pointer transition-colors hover:bg-bg-primary" role="button" tabIndex={0} aria-label={`Edit ${label}`} onClick={() => startEdit(key, device.system!.components[key])} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); startEdit(key, device.system!.components[key]); } }}>
            <span className="text-text-muted text-[11px] font-medium">{label}</span>
            {editingField === key ? (
              <input className="bg-bg-input border border-accent rounded-md px-2 py-1 text-text-primary text-xs text-right w-[200px] outline-none" value={editValue} onChange={(e) => setEditValue(e.target.value)} onBlur={() => saveEdit(key)} onKeyDown={(e) => { if (e.key === 'Enter') saveEdit(key); if (e.key === 'Escape') setEditingField(null); }} autoFocus onClick={(e) => e.stopPropagation()} />
            ) : (
              <span className={`text-xs ${device.system!.components[key] ? 'text-text-primary' : 'text-text-muted italic'}`}>{device.system!.components[key] || 'TBD'}</span>
            )}
          </div>
        ))}
      </div>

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
          <button className="w-full py-2 bg-transparent border border-dashed border-border-dashed rounded-lg text-text-muted text-[11px] hover:border-accent hover:text-accent transition-colors" aria-expanded={showAssigner} onClick={() => setShowAssigner(!showAssigner)}>+ Assign Game</button>
          {showAssigner && (
            <div className="bg-bg-card border border-border-primary rounded-lg mt-1.5 shadow-md overflow-hidden" role="listbox" aria-label="Available games">
              {unassignedGames.map((game) => (
                <div key={game.id} role="option" tabIndex={0} aria-selected={false} className="px-3 py-2.5 text-xs cursor-pointer border-b border-border-secondary last:border-b-0 hover:bg-bg-secondary hover:text-accent transition-colors" onClick={() => { assignGame(game.id, deviceId); setShowAssigner(false); }} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); assignGame(game.id, deviceId); setShowAssigner(false); } }}>{game.name}</div>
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

- [ ] **Step 2: Verify component rows display correctly**

Open a system device detail — component rows should have rounded-lg backgrounds, increased padding, and the cool-toned colors. Editing inline should still work.

- [ ] **Step 3: Commit**

```bash
git add rack-manager/src/components/Detail/SystemTab.tsx
git commit -m "style: restyle SystemTab with rounded component rows and updated spacing"
```

---

### Task 6: Restyle BudgetTab and AggregatedRequirements

**Files:**
- Modify: `rack-manager/src/components/Detail/BudgetTab.tsx`
- Modify: `rack-manager/src/components/Detail/AggregatedRequirements.tsx`

Update to match the new card/row styling. Remove duplicate header from BudgetTab since it's now in DetailSheet.

- [ ] **Step 1: Update BudgetTab**

Replace the entire contents of `rack-manager/src/components/Detail/BudgetTab.tsx` with:

```tsx
import { useStore } from '../../store/store';

interface Props {
  deviceId: string;
}

export function BudgetTab({ deviceId }: Props) {
  const { devices } = useStore();
  const device = devices[deviceId];

  if (!device?.system || device.system.status !== 'planning') {
    return <div className="p-5"><p className="text-text-muted text-xs">Budget tracking is available for systems in "planning" status.</p></div>;
  }

  const { budget, spent, budgetItems } = device.system;

  return (
    <div className="p-5">
      {budget !== null && (
        <div className="mb-5">
          <div className="h-2 bg-bg-secondary rounded-full overflow-hidden mb-1.5" role="progressbar" aria-valuenow={spent || 0} aria-valuemin={0} aria-valuemax={budget} aria-label={`Budget progress: ${spent || 0} of ${budget} SEK spent`}>
            <div className="h-full bg-accent rounded-full transition-[width] duration-300" style={{ width: `${Math.min(100, ((spent || 0) / budget) * 100)}%` }} />
          </div>
          <div className="flex justify-between text-[11px] text-text-muted">
            <span>{spent || 0} SEK spent</span>
            <span>{budget} SEK budget</span>
          </div>
        </div>
      )}

      {budgetItems.length > 0 && (
        <>
          <div className="text-[10px] uppercase tracking-widest text-text-muted mb-2">Target Specs</div>
          <div className="flex flex-col gap-1.5">
            {budgetItems.map((item, i) => (
              <div key={i} className="grid grid-cols-[1fr_1fr_auto_auto_auto] gap-3 items-center px-3 py-2 bg-bg-secondary rounded-lg text-[11px]">
                <span className="text-text-primary font-medium">{item.part}</span>
                <span className="text-text-secondary">{item.target}</span>
                <span className="text-text-muted">{item.maxSek} SEK</span>
                <span className="text-text-muted">{item.goodDealSek} SEK</span>
                <span className={`capitalize text-[10px] font-medium ${item.status === 'looking' ? 'text-status-amber-text' : item.status === 'purchased' ? 'text-status-green-text' : 'text-accent'}`}>{item.status}</span>
              </div>
            ))}
          </div>
        </>
      )}

      {budgetItems.length === 0 && budget === null && (
        <p className="text-text-muted text-xs mt-4">No budget data yet. Edit the system to set a budget and target specs.</p>
      )}
    </div>
  );
}
```

- [ ] **Step 2: Update AggregatedRequirements styling**

In `rack-manager/src/components/Detail/AggregatedRequirements.tsx`, replace the return JSX (the `<div className="mb-4 ...` block at the end) with:

```tsx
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
```

- [ ] **Step 3: Verify both tabs render correctly**

Open a planning-status device — budget tab should show updated row styling. Open an active system — aggregated requirements should have the rounded card background.

- [ ] **Step 4: Commit**

```bash
git add rack-manager/src/components/Detail/BudgetTab.tsx rack-manager/src/components/Detail/AggregatedRequirements.tsx
git commit -m "style: restyle BudgetTab and AggregatedRequirements with rounded card styling"
```

---

### Task 7: Restyle Games View and Game Cards

**Files:**
- Modify: `rack-manager/src/components/Games/GamesView.tsx`
- Modify: `rack-manager/src/components/Games/GameCard.tsx`

Update the games grid with rounded cards and the new button styling.

- [ ] **Step 1: Update GamesView button styling**

In `rack-manager/src/components/Games/GamesView.tsx`, replace the button element:

```tsx
<button className="px-3 py-1.5 bg-accent border-none rounded text-white text-[11px] font-semibold hover:opacity-90" onClick={() => setShowForm(true)}>+ Add Game</button>
```

With:

```tsx
<button className="px-4 py-1.5 bg-accent border-none rounded-full text-white text-[11px] font-semibold hover:opacity-90 transition-opacity" onClick={() => setShowForm(true)}>+ Add Game</button>
```

- [ ] **Step 2: Update GameCard border radius**

In `rack-manager/src/components/Games/GameCard.tsx`, replace:

```tsx
className="relative aspect-[2/3] rounded overflow-hidden cursor-pointer transition-transform duration-200 hover:scale-105 hover:shadow-[0_8px_24px_rgba(0,0,0,0.4)] hover:z-[1]"
```

With:

```tsx
className="relative aspect-[2/3] rounded-xl overflow-hidden cursor-pointer transition-transform duration-200 hover:scale-105 hover:shadow-[0_8px_24px_rgba(0,0,0,0.4)] hover:z-[1]"
```

- [ ] **Step 3: Verify games view styling**

Navigate to Games tab via sidebar — cards should have rounded-xl corners, add button should be pill-shaped.

- [ ] **Step 4: Commit**

```bash
git add rack-manager/src/components/Games/GamesView.tsx rack-manager/src/components/Games/GameCard.tsx
git commit -m "style: update Games view with pill button and rounded game cards"
```

---

### Task 8: Restyle Dialog Components

**Files:**
- Modify: `rack-manager/src/components/Rack/AddDeviceDialog.tsx`
- Modify: `rack-manager/src/components/Games/GameFormDialog.tsx`

Update dialog containers and buttons to match the new style.

- [ ] **Step 1: Update AddDeviceDialog styling**

In `rack-manager/src/components/Rack/AddDeviceDialog.tsx`, make these replacements:

Replace the `Dialog.Content` className:
```tsx
className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-bg-card border border-border-primary rounded-lg p-6 min-w-[360px] max-w-[calc(100vw-32px)] shadow-md z-[101] max-sm:min-w-0 max-sm:w-[calc(100vw-32px)]"
```

With:
```tsx
className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-bg-card border border-border-primary rounded-2xl p-6 min-w-[360px] max-w-[calc(100vw-32px)] shadow-md z-[101] max-sm:min-w-0 max-sm:w-[calc(100vw-32px)]"
```

Replace all input classNames that have `rounded` (not `rounded-*`) with `rounded-lg`:

Replace all occurrences in input and select classNames of `rounded text-text-primary` with `rounded-lg text-text-primary`. There are 5 input elements and 1 select element that need this change.

Replace the Cancel button className:
```tsx
className="px-4 py-2 rounded text-xs font-medium border border-border-primary bg-button-bg text-button-text hover:border-text-muted"
```
With:
```tsx
className="px-4 py-2 rounded-full text-xs font-medium border border-border-primary bg-button-bg text-button-text hover:border-text-muted transition-colors"
```

Replace the Submit button className:
```tsx
className="px-4 py-2 rounded text-xs font-medium bg-accent border-accent text-white hover:opacity-90"
```
With:
```tsx
className="px-4 py-2 rounded-full text-xs font-medium bg-accent border-none text-white hover:opacity-90 transition-opacity"
```

- [ ] **Step 2: Update GameFormDialog styling**

In `rack-manager/src/components/Games/GameFormDialog.tsx`, make equivalent changes:

Replace the `Dialog.Content` className:
```tsx
className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-bg-card border border-border-primary rounded-lg p-6 w-[420px] max-w-[calc(100vw-32px)] shadow-md z-[101] max-h-[85vh] overflow-y-auto"
```
With:
```tsx
className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-bg-card border border-border-primary rounded-2xl p-6 w-[420px] max-w-[calc(100vw-32px)] shadow-md z-[101] max-h-[85vh] overflow-y-auto"
```

Update `inputCls` constant:
```tsx
const inputCls = "w-full px-2.5 py-2 bg-bg-input border border-border-primary rounded text-text-primary text-[13px] focus:outline-none focus:border-accent";
```
With:
```tsx
const inputCls = "w-full px-2.5 py-2 bg-bg-input border border-border-primary rounded-lg text-text-primary text-[13px] focus:outline-none focus:border-accent";
```

Replace the Delete button className:
```tsx
className="px-4 py-2 rounded text-xs font-medium border border-status-red-text text-status-red-text hover:bg-status-red-bg mr-auto"
```
With:
```tsx
className="px-4 py-2 rounded-full text-xs font-medium border border-status-red-text text-status-red-text hover:bg-status-red-bg mr-auto transition-colors"
```

Replace the Cancel button className:
```tsx
className="px-4 py-2 rounded text-xs font-medium border border-border-primary bg-button-bg text-button-text hover:border-text-muted"
```
With:
```tsx
className="px-4 py-2 rounded-full text-xs font-medium border border-border-primary bg-button-bg text-button-text hover:border-text-muted transition-colors"
```

Replace the Submit button className:
```tsx
className="px-4 py-2 rounded text-xs font-medium bg-accent border-accent text-white hover:opacity-90"
```
With:
```tsx
className="px-4 py-2 rounded-full text-xs font-medium bg-accent border-none text-white hover:opacity-90 transition-opacity"
```

- [ ] **Step 3: Verify both dialogs**

Open the Add Device dialog from an empty slot — should have rounded-2xl container and pill buttons. Open a game card to edit — same treatment.

- [ ] **Step 4: Commit**

```bash
git add rack-manager/src/components/Rack/AddDeviceDialog.tsx rack-manager/src/components/Games/GameFormDialog.tsx
git commit -m "style: restyle dialogs with rounded containers and pill buttons"
```

---

### Task 9: Final Visual Polish

**Files:**
- Modify: `rack-manager/src/components/Rack/RackView.tsx` (minor)

Add the floating card wrapper around the rack area for visual consistency.

- [ ] **Step 1: Wrap rack in a card container**

In `rack-manager/src/components/Rack/RackView.tsx`, find the outer `div` that centers the rack content:

```tsx
<div className="flex flex-col items-center px-3 py-12 md:px-4 md:py-16 min-h-full before:flex-1 after:flex-1 before:content-[''] after:content-['']">
  <div className="w-full max-w-125">
```

Replace with:

```tsx
<div className="flex flex-col items-center px-4 py-8 md:px-6 md:py-12 min-h-full before:flex-1 after:flex-1 before:content-[''] after:content-['']">
  <div className="w-full max-w-125 bg-bg-card rounded-[14px] p-4 md:p-5 shadow-sm">
```

Also add the closing tag alignment — the existing `</div></div>` pair after the rack grid still closes these correctly.

- [ ] **Step 2: Verify the full app appearance**

Run the dev server and verify end to end:
- Sidebar with logo, Rack/Games icons, theme toggle at bottom
- Rack area wrapped in a floating card
- U-size label above the rack grid
- Detail sheet with pill tabs and updated component rows
- Games view with pill add button and rounded cards
- Both dialogs with rounded containers and pill buttons
- Toggle between light and dark mode — both should look intentional
- All interactions work: select device, drag-reorder, add device, edit game

- [ ] **Step 3: Commit**

```bash
git add rack-manager/src/components/Rack/RackView.tsx
git commit -m "style: wrap rack area in floating card container and adjust padding"
```
