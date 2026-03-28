# Radix + Tailwind UI Rebuild — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild all UI components from hand-rolled CSS to Radix UI primitives + Tailwind CSS v4, eliminating scroll bugs and creating a proper mobile-first responsive layout.

**Architecture:** Mobile-first layout with Radix ScrollArea as the single scroll container per view, Radix Dialog for modals and detail sheet, Radix Tabs for view switching. All styling via Tailwind utility classes with CSS custom properties for theming.

**Tech Stack:** React 19, Vite 8, TypeScript 5.9, Tailwind CSS v4, Radix UI (`radix-ui`), dnd-kit (existing)

---

## File Structure

```
src/
├── index.css                        ← Tailwind directives + theme CSS variables
├── main.tsx                         ← Entry (updated import)
├── types/index.ts                   (unchanged)
├── store/store.ts                   (unchanged)
├── data/                            (unchanged)
├── components/
│   ├── App.tsx                      ← Shell: theme effect, layout, view routing
│   ├── NavBar.tsx                   ← Top bar: title, U editor, view tabs, theme toggle
│   ├── Rack/
│   │   ├── RackView.tsx             ← Radix ScrollArea + rack body + add button
│   │   ├── RackSlot.tsx             ← dnd-kit sortable slot (updated classes)
│   │   ├── RackRail.tsx             ← SVG rail (remove CSS import)
│   │   └── AddDeviceDialog.tsx      ← Radix Dialog with device form
│   ├── Games/
│   │   ├── GamesView.tsx            ← Radix ScrollArea + header + grid
│   │   ├── GameCard.tsx             ← Cover art card (updated classes)
│   │   └── GameFormDialog.tsx       ← Radix Dialog with game form
│   ├── Detail/
│   │   ├── DetailSheet.tsx          ← Radix Dialog: bottom sheet (mobile) / side panel (desktop)
│   │   ├── SystemTab.tsx            ← Components, games, requirements (updated classes)
│   │   ├── BudgetTab.tsx            ← Budget display (updated classes)
│   │   └── AggregatedRequirements.tsx ← Requirements grid (updated classes)
│   └── SVG/                         (unchanged)
```

**Files to delete after rebuild:**
- `src/theme/variables.css`
- `src/components/Rack/RackPanel.css`
- `src/components/Games/Games.css`
- `src/components/Detail/DetailPanel.css`
- `src/components/Detail/MobileDetailSheet.css`
- `src/components/Detail/MobileDetailSheet.tsx`
- `src/components/Detail/DetailPanel.tsx`
- `src/components/GlobalNav.tsx`
- `src/components/Rack/RackPanel.tsx`
- `src/components/Detail/GamesTab.tsx`

---

### Task 1: Install Dependencies and Configure Tailwind

**Files:**
- Modify: `rack-manager/package.json`
- Modify: `rack-manager/vite.config.ts`
- Create: `rack-manager/src/index.css`
- Modify: `rack-manager/src/main.tsx`

- [ ] **Step 1: Install Tailwind CSS v4 and Radix UI**

```bash
cd rack-manager && npm install tailwindcss @tailwindcss/vite radix-ui
```

- [ ] **Step 2: Add Tailwind plugin to Vite config**

In `vite.config.ts`, add the import and plugin:

```typescript
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import fs from 'node:fs'
import path from 'node:path'
import type { Plugin } from 'vite'

const DATA_FILE = path.resolve(__dirname, 'data/rack-data.json')
const INITIAL_FILE = path.resolve(__dirname, 'src/data/initial-data.json')

function apiPlugin(): Plugin {
  return {
    name: 'rack-manager-api',
    configureServer(server) {
      server.middlewares.use('/api/data', (req, res) => {
        if (req.method === 'GET') {
          let data: string
          if (fs.existsSync(DATA_FILE)) {
            data = fs.readFileSync(DATA_FILE, 'utf-8')
          } else {
            data = fs.readFileSync(INITIAL_FILE, 'utf-8')
          }
          res.setHeader('Content-Type', 'application/json')
          res.end(data)
          return
        }

        if (req.method === 'POST') {
          let body = ''
          req.on('data', (chunk: Buffer) => { body += chunk.toString() })
          req.on('end', () => {
            const dir = path.dirname(DATA_FILE)
            if (!fs.existsSync(dir)) {
              fs.mkdirSync(dir, { recursive: true })
            }
            fs.writeFileSync(DATA_FILE, body, 'utf-8')
            res.setHeader('Content-Type', 'application/json')
            res.end(JSON.stringify({ ok: true }))
          })
          return
        }

        res.statusCode = 405
        res.end()
      })
    },
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss(), apiPlugin()],
  server: {
    host: true,
  },
  preview: {
    host: true,
  },
})
```

- [ ] **Step 3: Create `src/index.css` with Tailwind directives and theme tokens**

```css
@import "tailwindcss";

@theme {
  --color-bg-primary: var(--bg-primary);
  --color-bg-secondary: var(--bg-secondary);
  --color-bg-card: var(--bg-card);
  --color-bg-rack: var(--bg-rack);
  --color-bg-input: var(--bg-input);

  --color-text-primary: var(--text-primary);
  --color-text-secondary: var(--text-secondary);
  --color-text-muted: var(--text-muted);
  --color-text-faint: var(--text-faint);

  --color-border-primary: var(--border-primary);
  --color-border-secondary: var(--border-secondary);
  --color-border-rack: var(--border-rack);
  --color-border-dashed: var(--border-dashed);

  --color-accent: var(--accent);
  --color-accent-glow: var(--accent-glow);

  --color-status-green-bg: var(--status-green-bg);
  --color-status-green-text: var(--status-green-text);
  --color-status-amber-bg: var(--status-amber-bg);
  --color-status-amber-text: var(--status-amber-text);
  --color-status-red-bg: var(--status-red-bg);
  --color-status-red-text: var(--status-red-text);
  --color-status-grey-bg: var(--status-grey-bg);
  --color-status-grey-text: var(--status-grey-text);

  --color-rack-rail-bg: var(--rack-rail-bg);
  --color-rack-hole-fill: var(--rack-hole-fill);

  --color-button-bg: var(--button-bg);
  --color-button-border: var(--button-border);
  --color-button-text: var(--button-text);

  --color-tab-bg: var(--tab-bg);
  --color-tab-active: var(--tab-active-text);
  --color-tab-inactive: var(--tab-inactive-text);

  --shadow-sm: var(--shadow-sm);
  --shadow-md: var(--shadow-md);
}

@layer base {
  :root,
  [data-theme='light'] {
    --bg-primary: #f5f5f5;
    --bg-secondary: #eaeaea;
    --bg-card: #ffffff;
    --bg-rack: #d8d8d8;
    --bg-input: #ffffff;

    --text-primary: #222222;
    --text-secondary: #666666;
    --text-muted: #999999;
    --text-faint: #bbbbbb;

    --border-primary: #dddddd;
    --border-secondary: #eeeeee;
    --border-rack: #999999;
    --border-dashed: #cccccc;

    --accent: #e88000;
    --accent-glow: rgba(232, 128, 0, 0.25);

    --status-green-bg: #d4edda;
    --status-green-text: #155724;
    --status-amber-bg: #fff3cd;
    --status-amber-text: #856404;
    --status-red-bg: #f8d7da;
    --status-red-text: #721c24;
    --status-grey-bg: #e9ecef;
    --status-grey-text: #6c757d;

    --rack-rail-bg: #a0a0a0;
    --rack-hole-fill: #666666;

    --button-bg: #ffffff;
    --button-border: #dddddd;
    --button-text: #666666;

    --tab-bg: #f0f0f0;
    --tab-active-text: var(--accent);
    --tab-inactive-text: #999999;

    --shadow-sm: 0 1px 3px rgba(0, 0, 0, 0.08);
    --shadow-md: 0 2px 8px rgba(0, 0, 0, 0.1);
  }

  [data-theme='dark'] {
    --bg-primary: #111111;
    --bg-secondary: #1a1a1a;
    --bg-card: #222222;
    --bg-rack: #1e1e1e;
    --bg-input: #2a2a2a;

    --text-primary: #eeeeee;
    --text-secondary: #aaaaaa;
    --text-muted: #777777;
    --text-faint: #444444;

    --border-primary: #333333;
    --border-secondary: #2a2a2a;
    --border-rack: #555555;
    --border-dashed: #444444;

    --accent: #f59e0b;
    --accent-glow: rgba(245, 158, 11, 0.25);

    --status-green-bg: #1a3a2a;
    --status-green-text: #8fc;
    --status-amber-bg: #3a3a1a;
    --status-amber-text: #fc8;
    --status-red-bg: #3a1a1a;
    --status-red-text: #f88;
    --status-grey-bg: #2a2a2a;
    --status-grey-text: #888;

    --rack-rail-bg: #2a2a2a;
    --rack-hole-fill: #111111;

    --button-bg: #2a2a2a;
    --button-border: #444444;
    --button-text: #aaaaaa;

    --tab-bg: #1a1a1a;
    --tab-active-text: var(--accent);
    --tab-inactive-text: #666666;

    --shadow-sm: 0 1px 3px rgba(0, 0, 0, 0.3);
    --shadow-md: 0 2px 8px rgba(0, 0, 0, 0.4);
  }

  * {
    margin: 0;
    padding: 0;
    box-sizing: border-box;
  }

  body {
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    background: var(--bg-primary);
    color: var(--text-primary);
    min-height: 100vh;
  }

  button {
    cursor: pointer;
    font-family: inherit;
  }

  input, select, textarea {
    font-family: inherit;
  }

  /* Radix ScrollArea styling */
  [data-radix-scroll-area-viewport] {
    /* Prevent iOS zoom on focus */
    @media (max-width: 768px) {
      & input, & select, & textarea {
        font-size: 16px;
      }
    }
  }
}
```

- [ ] **Step 4: Update `src/main.tsx` to import the new CSS**

```typescript
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './components/App';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
```

- [ ] **Step 5: Verify Tailwind is working**

Run: `cd rack-manager && npx vite build 2>&1 | head -20`
Expected: Build succeeds with no errors.

- [ ] **Step 6: Commit**

```bash
git add rack-manager/package.json rack-manager/package-lock.json rack-manager/vite.config.ts rack-manager/src/index.css rack-manager/src/main.tsx
git commit -m "feat: install Tailwind CSS v4 and Radix UI, configure build"
```

---

### Task 2: Build NavBar Component

**Files:**
- Create: `rack-manager/src/components/NavBar.tsx`

- [ ] **Step 1: Create `NavBar.tsx`**

This replaces `GlobalNav.tsx`. Contains: app title, editable U-size, view tab triggers (Rack/Games), and theme toggle. Uses Radix Tabs triggers passed from parent.

```tsx
import { useState } from 'react';
import { Tabs } from 'radix-ui';
import { useStore } from '../store/store';

export function NavBar() {
  const { theme, toggleTheme, rack, setTotalU } = useStore();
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

  return (
    <div className="flex items-center justify-between h-11 shrink-0 px-4 bg-bg-card border-b border-border-primary">
      <div className="flex items-center gap-2.5">
        <span className="text-[13px] font-semibold uppercase tracking-wide text-text-primary hidden md:inline">
          Rack Manager
        </span>
        <span className="hidden md:block w-px h-4 bg-border-primary" />
        {editingU ? (
          <form className="flex items-center gap-0.5" onSubmit={(e) => { e.preventDefault(); handleUSubmit(); }}>
            <input
              type="number"
              min="1"
              max="50"
              value={uInput}
              onChange={(e) => setUInput(e.target.value)}
              onBlur={handleUSubmit}
              autoFocus
              className="w-9 px-1 py-0.5 bg-bg-input border border-accent rounded text-text-primary text-xs font-medium text-center outline-none [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none [-moz-appearance:textfield]"
            />
            <span className="text-xs text-text-muted font-medium">U</span>
          </form>
        ) : (
          <span
            className="text-xs text-text-muted font-medium cursor-pointer border-b border-dashed border-text-faint hover:text-accent hover:border-accent"
            onClick={() => { setUInput(String(rack.totalU)); setEditingU(true); }}
          >
            {rack.totalU}U
          </span>
        )}
      </div>

      <div className="flex items-center gap-2">
        <Tabs.List className="flex items-center gap-1">
          <Tabs.Trigger
            value="rack"
            className="text-xs font-medium px-2.5 py-1 rounded text-tab-inactive data-[state=active]:text-text-primary hover:text-text-primary hover:bg-bg-secondary transition-colors"
          >
            Rack
          </Tabs.Trigger>
          <Tabs.Trigger
            value="games"
            className="text-xs font-medium px-2.5 py-1 rounded text-tab-inactive data-[state=active]:text-text-primary hover:text-text-primary hover:bg-bg-secondary transition-colors"
          >
            Games
          </Tabs.Trigger>
        </Tabs.List>

        <button
          className="flex items-center justify-center w-8 h-8 rounded-md bg-transparent text-text-secondary hover:bg-bg-secondary hover:text-text-primary transition-colors border-none"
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
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add rack-manager/src/components/NavBar.tsx
git commit -m "feat: add NavBar component with Radix Tabs triggers"
```

---

### Task 3: Build RackView (Replaces RackPanel)

**Files:**
- Create: `rack-manager/src/components/Rack/RackView.tsx`
- Modify: `rack-manager/src/components/Rack/RackSlot.tsx`
- Modify: `rack-manager/src/components/Rack/RackRail.tsx`

- [ ] **Step 1: Create `RackView.tsx`**

Single Radix ScrollArea wrapping the rack. Contains dnd-kit context, rack body with rails and slots, and the add device button. Auto-scroll during drag targets the ScrollArea viewport.

```tsx
import { useState, useRef, useCallback, useEffect } from 'react';
import { ScrollArea } from 'radix-ui';
import { DndContext, DragOverlay, closestCenter, KeyboardSensor, MouseSensor, TouchSensor, useSensor, useSensors, type DragStartEvent, type DragEndEvent } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy, arrayMove } from '@dnd-kit/sortable';
import { useStore } from '../../store/store';
import { RackSlotComponent, RackSlotOverlay } from './RackSlot';
import { RackRail } from './RackRail';
import { AddDeviceDialog } from './AddDeviceDialog';

const SVG_U_HEIGHT = 44;
const EDGE_THRESHOLD = 80;
const MAX_SCROLL_SPEED = 15;

export function RackView() {
  const { rack, devices, selectedDeviceId, selectDevice, reorderSlots } = useStore();
  const [activeId, setActiveId] = useState<string | null>(null);
  const [showAddDialog, setShowAddDialog] = useState(false);
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const pointerYRef = useRef<number | null>(null);

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 8 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 300, tolerance: 8 } }),
    useSensor(KeyboardSensor)
  );

  // Auto-scroll during drag
  const startAutoScroll = useCallback(() => {
    function tick() {
      const container = viewportRef.current;
      const pointerY = pointerYRef.current;
      if (!container || pointerY === null) return;
      const rect = container.getBoundingClientRect();
      const topEdge = pointerY - rect.top;
      const bottomEdge = rect.bottom - pointerY;
      let scrollDelta = 0;
      if (topEdge < EDGE_THRESHOLD) {
        scrollDelta = -MAX_SCROLL_SPEED * (1 - topEdge / EDGE_THRESHOLD);
      } else if (bottomEdge < EDGE_THRESHOLD) {
        scrollDelta = MAX_SCROLL_SPEED * (1 - bottomEdge / EDGE_THRESHOLD);
      }
      if (scrollDelta !== 0) container.scrollBy(0, scrollDelta);
      rafRef.current = requestAnimationFrame(tick);
    }
    rafRef.current = requestAnimationFrame(tick);
  }, []);

  const stopAutoScroll = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    pointerYRef.current = null;
  }, []);

  useEffect(() => {
    if (!activeId) return;
    function onPointerMove(e: PointerEvent) { pointerYRef.current = e.clientY; }
    function onTouchMove(e: TouchEvent) { pointerYRef.current = e.touches[0].clientY; }
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('touchmove', onTouchMove);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('touchmove', onTouchMove);
    };
  }, [activeId]);

  // Build rack items
  interface RackItem { type: 'device' | 'empty'; deviceId?: string; startU: number; uSize: number; }
  const rackItems: RackItem[] = [];
  const sortableIds: string[] = [];
  let u = 1;
  while (u <= rack.totalU) {
    const slot = rack.slots.find((s) => s.startU === u);
    if (slot) {
      const device = devices[slot.deviceId];
      if (device) {
        sortableIds.push(device.id);
        rackItems.push({ type: 'device', deviceId: device.id, startU: u, uSize: device.uSize });
        u += device.uSize;
        continue;
      }
    }
    rackItems.push({ type: 'empty', startU: u, uSize: 1 });
    u++;
  }

  const uLabels = rackItems.map((item, idx) => {
    const nums = Array.from({ length: item.uSize }, (_, i) => item.startU + i);
    return (
      <div key={idx} className="flex flex-col min-h-0" style={{ flex: item.uSize }}>
        {nums.map((n) => (
          <span key={n} className="text-text-faint text-[9px] text-right w-[18px] flex-1 flex items-center justify-end">{n}</span>
        ))}
      </div>
    );
  });

  function handleDragStart(event: DragStartEvent) {
    setActiveId(String(event.active.id));
    if (navigator.vibrate) navigator.vibrate(20);
    startAutoScroll();
  }

  function handleDragEnd(event: DragEndEvent) {
    stopAutoScroll();
    setActiveId(null);
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldOrder = rack.slots.map((s) => s.deviceId);
    const activeIdx = oldOrder.indexOf(String(active.id));
    const overIdx = oldOrder.indexOf(String(over.id));
    if (activeIdx === -1 || overIdx === -1) return;
    const newOrder = arrayMove(oldOrder, activeIdx, overIdx);
    let nextU = 1;
    const newSlots = newOrder.map((deviceId) => {
      const dev = devices[deviceId];
      const startU = nextU;
      nextU += dev ? dev.uSize : 1;
      return { startU, deviceId };
    });
    reorderSlots(newSlots);
  }

  function handleDragCancel() {
    stopAutoScroll();
    setActiveId(null);
  }

  const activeDevice = activeId ? devices[activeId] : null;

  return (
    <ScrollArea.Root className="flex-1 min-h-0">
      <ScrollArea.Viewport
        ref={viewportRef}
        className="h-full w-full"
      >
        <div className="flex flex-col items-center px-3 py-4 md:px-4 min-h-full before:flex-1 after:flex-1 before:content-[''] after:content-['']">
          <div className="flex flex-row items-stretch gap-1.5 w-full">
            {/* U numbers */}
            <div className="flex flex-col gap-px shrink-0 pt-1 pb-1">
              {uLabels}
            </div>

            {/* Rack frame */}
            <div className="flex flex-row items-stretch flex-1 min-w-0 border border-border-rack rounded overflow-hidden bg-bg-rack">
              <RackRail totalU={rack.totalU} uHeight={SVG_U_HEIGHT} side="left" />
              <div className="flex flex-col gap-px flex-1 min-w-0 p-1 select-none [&_svg]:select-none [&_svg]:pointer-events-none [-webkit-touch-callout:none]">
                <DndContext
                  sensors={sensors}
                  collisionDetection={closestCenter}
                  onDragStart={handleDragStart}
                  onDragEnd={handleDragEnd}
                  onDragCancel={handleDragCancel}
                >
                  <SortableContext items={sortableIds} strategy={verticalListSortingStrategy}>
                    {rackItems.map((item) => {
                      if (item.type === 'device' && item.deviceId) {
                        const device = devices[item.deviceId];
                        if (!device) return null;
                        return (
                          <RackSlotComponent
                            key={device.id}
                            device={device}
                            isSelected={selectedDeviceId === device.id}
                            onClick={() => selectDevice(device.id)}
                          />
                        );
                      }
                      return (
                        <div key={`empty-${item.startU}`} className="border border-dashed border-border-dashed flex items-center justify-center aspect-[400/44] opacity-50">
                          <span className="text-text-faint text-[9px]">empty</span>
                        </div>
                      );
                    })}
                  </SortableContext>
                  <DragOverlay dropAnimation={null}>
                    {activeDevice ? <RackSlotOverlay device={activeDevice} /> : null}
                  </DragOverlay>
                </DndContext>
              </div>
              <RackRail totalU={rack.totalU} uHeight={SVG_U_HEIGHT} side="right" />
            </div>
          </div>

          <button
            className="mt-2 w-full py-2 bg-button-bg border border-button-border rounded text-button-text text-[11px] hover:border-accent hover:text-accent transition-colors"
            onClick={() => setShowAddDialog(true)}
          >
            + Add Device
          </button>
        </div>
      </ScrollArea.Viewport>
      <ScrollArea.Scrollbar orientation="vertical" className="flex touch-none select-none p-0.5 transition-colors w-2.5 hover:bg-bg-secondary">
        <ScrollArea.Thumb className="relative flex-1 rounded-full bg-border-primary" />
      </ScrollArea.Scrollbar>

      <AddDeviceDialog open={showAddDialog} onOpenChange={setShowAddDialog} />
    </ScrollArea.Root>
  );
}
```

- [ ] **Step 2: Update `RackSlot.tsx`** — remove CSS import, use Tailwind classes

```tsx
import { useSortable, type AnimateLayoutChanges } from '@dnd-kit/sortable';
import type { Device } from '../../types';
import { DeviceSVG } from '../SVG/generator';

const noLayoutAnimation: AnimateLayoutChanges = () => false;

interface Props {
  device: Device;
  isSelected: boolean;
  onClick: () => void;
}

export function RackSlotComponent({ device, isSelected, onClick }: Props) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useSortable({
    id: device.id,
    animateLayoutChanges: noLayoutAnimation,
  });

  const style: React.CSSProperties = {
    transform: transform
      ? `translate3d(${Math.round(transform.x)}px, ${Math.round(transform.y)}px, 0)`
      : undefined,
    transition: isDragging ? 'none' : undefined,
    opacity: isDragging ? 0.4 : 1,
    zIndex: isDragging ? 10 : undefined,
    position: 'relative' as const,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`cursor-pointer overflow-hidden select-none [-webkit-touch-callout:none] [&_svg]:block [&_svg]:w-full [&_svg]:h-auto ${isSelected ? 'outline-2 outline-accent -outline-offset-1 rounded-sm shadow-[0_0_12px_var(--accent-glow)]' : ''}`}
      onClick={onClick}
      {...attributes}
      {...listeners}
    >
      <DeviceSVG name={device.name} productName={device.productName} uSize={device.uSize} />
    </div>
  );
}

export function RackSlotOverlay({ device }: { device: Device }) {
  return (
    <div className="rounded shadow-[0_4px_16px_rgba(0,0,0,0.25)] opacity-95 overflow-hidden pointer-events-none leading-none [&_svg]:block [&_svg]:w-full [&_svg]:h-auto">
      <DeviceSVG name={device.name} productName={device.productName} uSize={device.uSize} />
    </div>
  );
}
```

- [ ] **Step 3: Update `RackRail.tsx`** — remove CSS import

```tsx
interface Props {
  totalU: number;
  uHeight: number;
  side: 'left' | 'right';
}

const RAIL_W = 18;
const HOLE_W = 6;
const HOLE_H = 4;
const PAD = 4;

export function RackRail({ totalU, uHeight, side }: Props) {
  const gap = 1;
  const slotsH = totalU * uHeight + (totalU - 1) * gap;
  const viewH = slotsH + PAD * 2;

  return (
    <svg
      className="shrink-0 w-[18px] block h-auto"
      viewBox={`0 0 ${RAIL_W} ${viewH}`}
      preserveAspectRatio="none"
    >
      <rect x="0" y="0" width={RAIL_W} height={viewH} fill="var(--rack-rail-bg)" />
      {Array.from({ length: totalU }, (_, i) => {
        const yCenter = PAD + i * (uHeight + gap) + uHeight / 2;
        const holeX = (RAIL_W - HOLE_W) / 2;
        return (
          <rect
            key={i}
            x={holeX}
            y={yCenter - HOLE_H / 2}
            width={HOLE_W}
            height={HOLE_H}
            rx="1"
            fill="var(--rack-hole-fill)"
          />
        );
      })}
    </svg>
  );
}
```

- [ ] **Step 4: Commit**

```bash
git add rack-manager/src/components/Rack/RackView.tsx rack-manager/src/components/Rack/RackSlot.tsx rack-manager/src/components/Rack/RackRail.tsx
git commit -m "feat: add RackView with Radix ScrollArea and updated slots/rails"
```

---

### Task 4: Build AddDeviceDialog

**Files:**
- Create: `rack-manager/src/components/Rack/AddDeviceDialog.tsx`

- [ ] **Step 1: Create `AddDeviceDialog.tsx`**

```tsx
import { useState } from 'react';
import { Dialog } from 'radix-ui';
import { useStore } from '../../store/store';
import type { DeviceType } from '../../types';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function AddDeviceDialog({ open, onOpenChange }: Props) {
  const { rack, devices, addDevice } = useStore();
  const [name, setName] = useState('');
  const [productName, setProductName] = useState('');
  const [type, setType] = useState<DeviceType>('utility');
  const [uSize, setUSize] = useState(1);
  const [isSystem, setIsSystem] = useState(false);
  const [user, setUser] = useState('Craig');

  function findFirstAvailableU(): number {
    const occupied = new Set<number>();
    for (const slot of rack.slots) {
      const dev = devices[slot.deviceId];
      if (!dev) continue;
      for (let u = slot.startU; u < slot.startU + dev.uSize; u++) {
        occupied.add(u);
      }
    }
    for (let u = 1; u <= rack.totalU - uSize + 1; u++) {
      let fits = true;
      for (let i = 0; i < uSize; i++) {
        if (occupied.has(u + i)) { fits = false; break; }
      }
      if (fits) return u;
    }
    return -1;
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    const id = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/-+$/, '');
    const startU = findFirstAvailableU();
    if (startU === -1) return;
    addDevice(
      {
        id: `${id}-${Date.now()}`,
        name: name.trim(),
        productName: productName.trim() || name.trim(),
        type: isSystem ? 'system' : type,
        uSize,
        system: isSystem
          ? { user, status: 'planning', components: { cpu: null, gpu: null, motherboard: null, ram: null, psu: null, cooler: null, storage: null }, peripherals: [], budget: null, spent: null, budgetItems: [] }
          : null,
      },
      startU
    );
    setName(''); setProductName(''); setUSize(1); setIsSystem(false);
    onOpenChange(false);
  }

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 bg-black/50 z-[100]" />
        <Dialog.Content className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-bg-card border border-border-primary rounded-lg p-6 min-w-[360px] max-w-[calc(100vw-32px)] shadow-md z-[101] max-sm:min-w-0 max-sm:w-[calc(100vw-32px)]">
          <Dialog.Title className="mb-4 text-base font-semibold">Add Device</Dialog.Title>
          <form onSubmit={handleSubmit}>
            <div className="mb-3">
              <label className="block text-[11px] uppercase tracking-wide text-text-muted mb-1">Name</label>
              <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Gaming PC" autoFocus className="w-full px-2.5 py-2 bg-bg-input border border-border-primary rounded text-text-primary text-[13px] focus:outline-none focus:border-accent" />
            </div>
            <div className="mb-3">
              <label className="block text-[11px] uppercase tracking-wide text-text-muted mb-1">Product Name</label>
              <input value={productName} onChange={(e) => setProductName(e.target.value)} placeholder="e.g. Silverstone RM44 4U" className="w-full px-2.5 py-2 bg-bg-input border border-border-primary rounded text-text-primary text-[13px] focus:outline-none focus:border-accent" />
            </div>
            <div className="mb-3">
              <label className="block text-[11px] uppercase tracking-wide text-text-muted mb-1">U Size</label>
              <input type="number" min="1" max="25" value={uSize} onChange={(e) => setUSize(Number(e.target.value))} className="w-full px-2.5 py-2 bg-bg-input border border-border-primary rounded text-text-primary text-[13px] focus:outline-none focus:border-accent" />
            </div>
            <div className="mb-3">
              <label className="flex items-center gap-1.5 text-[13px] text-text-primary">
                <input type="checkbox" checked={isSystem} onChange={(e) => setIsSystem(e.target.checked)} />
                This is a computer system
              </label>
            </div>
            {isSystem ? (
              <div className="mb-3">
                <label className="block text-[11px] uppercase tracking-wide text-text-muted mb-1">User</label>
                <input value={user} onChange={(e) => setUser(e.target.value)} placeholder="e.g. Craig" className="w-full px-2.5 py-2 bg-bg-input border border-border-primary rounded text-text-primary text-[13px] focus:outline-none focus:border-accent" />
              </div>
            ) : (
              <div className="mb-3">
                <label className="block text-[11px] uppercase tracking-wide text-text-muted mb-1">Type</label>
                <select value={type} onChange={(e) => setType(e.target.value as DeviceType)} className="w-full px-2.5 py-2 bg-bg-input border border-border-primary rounded text-text-primary text-[13px] focus:outline-none focus:border-accent">
                  <option value="utility">Utility</option>
                  <option value="network">Network</option>
                  <option value="power">Power</option>
                  <option value="cooling">Cooling</option>
                  <option value="storage">Storage</option>
                </select>
              </div>
            )}
            <div className="flex gap-2 justify-end mt-4">
              <Dialog.Close asChild>
                <button type="button" className="px-4 py-2 rounded text-xs font-medium border border-border-primary bg-button-bg text-button-text hover:border-text-muted">Cancel</button>
              </Dialog.Close>
              <button type="submit" className="px-4 py-2 rounded text-xs font-medium bg-accent border-accent text-white hover:opacity-90">Add</button>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add rack-manager/src/components/Rack/AddDeviceDialog.tsx
git commit -m "feat: add AddDeviceDialog with Radix Dialog"
```

---

### Task 5: Build GamesView and GameCard

**Files:**
- Create: `rack-manager/src/components/Games/GamesView.tsx`
- Modify: `rack-manager/src/components/Games/GameCard.tsx`

- [ ] **Step 1: Create `GamesView.tsx`**

Single Radix ScrollArea. No nested scroll containers.

```tsx
import { useState } from 'react';
import { ScrollArea } from 'radix-ui';
import { useStore } from '../../store/store';
import { GameCard } from './GameCard';
import { GameFormDialog } from './GameFormDialog';
import type { Game } from '../../types';

export function GamesView() {
  const { games } = useStore();
  const [showForm, setShowForm] = useState(false);
  const [editingGame, setEditingGame] = useState<Game | null>(null);
  const gameList = Object.values(games);

  return (
    <ScrollArea.Root className="flex-1 min-h-0">
      <ScrollArea.Viewport className="h-full w-full">
        <div className="p-5 pb-20">
          <div className="flex justify-between items-center mb-4">
            <span className="text-[10px] uppercase tracking-widest text-text-muted">{gameList.length} Games</span>
            <button className="px-3 py-1.5 bg-accent border-none rounded text-white text-[11px] font-semibold hover:opacity-90" onClick={() => setShowForm(true)}>+ Add Game</button>
          </div>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(140px,1fr))] gap-4">
            {gameList.map((game) => (
              <GameCard key={game.id} game={game} onClick={() => setEditingGame(game)} />
            ))}
          </div>
        </div>
      </ScrollArea.Viewport>
      <ScrollArea.Scrollbar orientation="vertical" className="flex touch-none select-none p-0.5 transition-colors w-2.5 hover:bg-bg-secondary">
        <ScrollArea.Thumb className="relative flex-1 rounded-full bg-border-primary" />
      </ScrollArea.Scrollbar>

      <GameFormDialog game={null} open={showForm} onOpenChange={setShowForm} />
      {editingGame && <GameFormDialog game={editingGame} open={true} onOpenChange={(open) => { if (!open) setEditingGame(null); }} />}
    </ScrollArea.Root>
  );
}
```

- [ ] **Step 2: Update `GameCard.tsx`** — remove CSS imports, use Tailwind

```tsx
import type { Game } from '../../types';

interface Props {
  game: Game;
  onClick: () => void;
}

function gameGradient(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  const h1 = Math.abs(hash % 360);
  const h2 = (h1 + 40) % 360;
  const h3 = (h1 + 80) % 360;
  return `linear-gradient(135deg, hsl(${h1}, 40%, 15%) 0%, hsl(${h2}, 35%, 18%) 50%, hsl(${h3}, 30%, 12%) 100%)`;
}

export function GameCard({ game, onClick }: Props) {
  return (
    <div className="relative aspect-[2/3] rounded overflow-hidden cursor-pointer transition-transform duration-200 hover:scale-105 hover:shadow-[0_8px_24px_rgba(0,0,0,0.4)] hover:z-[1]" onClick={onClick}>
      <div
        className="absolute inset-0 bg-cover bg-center after:content-[''] after:absolute after:bottom-0 after:left-0 after:right-0 after:h-[60%] after:bg-gradient-to-t after:from-black/85 after:via-black/40 after:via-50% after:to-transparent after:pointer-events-none"
        style={{ background: game.coverArt ? `url(${game.coverArt}) center/cover` : gameGradient(game.name) }}
      />
      {game.status !== 'target' && (
        <span className={`absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded text-[8px] font-semibold uppercase tracking-wide z-[2] backdrop-blur-sm text-white ${
          game.status === 'playable' ? 'bg-green-500/80' :
          game.status === 'playing' ? 'bg-blue-500/80' :
          'bg-gray-500/70'
        }`}>
          {game.status}
        </span>
      )}
      <div className="absolute bottom-0 left-0 right-0 p-2 z-[2]">
        <span className="text-white text-[11px] font-bold leading-tight drop-shadow-[0_1px_3px_rgba(0,0,0,0.6)]">{game.name}</span>
      </div>
    </div>
  );
}
```

- [ ] **Step 3: Commit**

```bash
git add rack-manager/src/components/Games/GamesView.tsx rack-manager/src/components/Games/GameCard.tsx
git commit -m "feat: add GamesView with Radix ScrollArea and updated GameCard"
```

---

### Task 6: Build GameFormDialog

**Files:**
- Create: `rack-manager/src/components/Games/GameFormDialog.tsx`

- [ ] **Step 1: Create `GameFormDialog.tsx`**

```tsx
import { useState, useEffect } from 'react';
import { Dialog } from 'radix-ui';
import { useStore } from '../../store/store';
import type { Game, GameStatus } from '../../types';

interface Props {
  game: Game | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function GameFormDialog({ game, open, onOpenChange }: Props) {
  const { addGame, updateGame, removeGame } = useStore();
  const isEditing = !!game;

  const [name, setName] = useState('');
  const [status, setStatus] = useState<GameStatus>('target');
  const [resolution, setResolution] = useState('1440p');
  const [storageGb, setStorageGb] = useState('');
  const [coverArt, setCoverArt] = useState('');
  const [minGpu, setMinGpu] = useState('');
  const [recGpu, setRecGpu] = useState('');
  const [minCpu, setMinCpu] = useState('');
  const [recCpu, setRecCpu] = useState('');
  const [minRam, setMinRam] = useState('');
  const [recRam, setRecRam] = useState('');

  useEffect(() => {
    if (game) {
      setName(game.name); setStatus(game.status); setResolution(game.resolution);
      setStorageGb(game.storageGb?.toString() || ''); setCoverArt(game.coverArt || '');
      setMinGpu(game.requirements.minGpu); setRecGpu(game.requirements.recGpu);
      setMinCpu(game.requirements.minCpu); setRecCpu(game.requirements.recCpu);
      setMinRam(game.requirements.minRam?.toString() || ''); setRecRam(game.requirements.recRam?.toString() || '');
    } else {
      setName(''); setStatus('target'); setResolution('1440p'); setStorageGb('');
      setCoverArt(''); setMinGpu(''); setRecGpu(''); setMinCpu(''); setRecCpu('');
      setMinRam(''); setRecRam('');
    }
  }, [game, open]);

  const inputCls = "w-full px-2.5 py-2 bg-bg-input border border-border-primary rounded text-text-primary text-[13px] focus:outline-none focus:border-accent";
  const labelCls = "block text-[11px] uppercase tracking-wide text-text-muted mb-1";

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    const gameData = {
      name: name.trim(), coverArt: coverArt.trim() || null, status, resolution,
      storageGb: storageGb ? parseInt(storageGb, 10) : null,
      requirements: { minGpu, recGpu, minCpu, recCpu, minRam: minRam ? parseInt(minRam, 10) : 0, recRam: recRam ? parseInt(recRam, 10) : 0 },
    };
    if (isEditing && game) {
      updateGame(game.id, gameData);
    } else {
      const id = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/-+$/, '');
      addGame({ id: `${id}-${Date.now()}`, systemIds: [], ...gameData });
    }
    onOpenChange(false);
  }

  function handleDelete() {
    if (game && confirm(`Remove "${game.name}" from the library?`)) {
      removeGame(game.id);
      onOpenChange(false);
    }
  }

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 bg-black/50 z-[100]" />
        <Dialog.Content className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-bg-card border border-border-primary rounded-lg p-6 w-[420px] max-w-[calc(100vw-32px)] shadow-md z-[101] max-h-[85vh] overflow-y-auto">
          <Dialog.Title className="mb-4 text-base font-semibold">{isEditing ? 'Edit Game' : 'Add Game'}</Dialog.Title>
          <form onSubmit={handleSubmit}>
            <div className="mb-3"><label className={labelCls}>Name</label><input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Cyberpunk 2077" autoFocus className={inputCls} /></div>
            <div className="mb-3"><label className={labelCls}>Status</label>
              <select value={status} onChange={(e) => setStatus(e.target.value as GameStatus)} className={inputCls}>
                <option value="target">Target</option><option value="playable">Playable</option><option value="playing">Playing</option><option value="completed">Completed</option>
              </select>
            </div>
            <div className="mb-3"><label className={labelCls}>Cover Art URL</label><input value={coverArt} onChange={(e) => setCoverArt(e.target.value)} placeholder="https://..." className={inputCls} /></div>
            <div className="flex gap-2">
              <div className="mb-3 flex-1"><label className={labelCls}>Resolution</label><input value={resolution} onChange={(e) => setResolution(e.target.value)} className={inputCls} /></div>
              <div className="mb-3 flex-1"><label className={labelCls}>Storage (GB)</label><input type="number" value={storageGb} onChange={(e) => setStorageGb(e.target.value)} className={inputCls} /></div>
            </div>
            <div className="text-[10px] uppercase tracking-widest text-text-muted mt-2 mb-2">Requirements</div>
            <div className="flex gap-2">
              <div className="mb-3 flex-1"><label className={labelCls}>Min GPU</label><input value={minGpu} onChange={(e) => setMinGpu(e.target.value)} placeholder="GTX 1060" className={inputCls} /></div>
              <div className="mb-3 flex-1"><label className={labelCls}>Rec GPU</label><input value={recGpu} onChange={(e) => setRecGpu(e.target.value)} placeholder="RTX 2060 Super" className={inputCls} /></div>
            </div>
            <div className="flex gap-2">
              <div className="mb-3 flex-1"><label className={labelCls}>Min CPU</label><input value={minCpu} onChange={(e) => setMinCpu(e.target.value)} placeholder="Intel i5-6600" className={inputCls} /></div>
              <div className="mb-3 flex-1"><label className={labelCls}>Rec CPU</label><input value={recCpu} onChange={(e) => setRecCpu(e.target.value)} placeholder="Intel i7-12700" className={inputCls} /></div>
            </div>
            <div className="flex gap-2">
              <div className="mb-3 flex-1"><label className={labelCls}>Min RAM (GB)</label><input type="number" value={minRam} onChange={(e) => setMinRam(e.target.value)} className={inputCls} /></div>
              <div className="mb-3 flex-1"><label className={labelCls}>Rec RAM (GB)</label><input type="number" value={recRam} onChange={(e) => setRecRam(e.target.value)} className={inputCls} /></div>
            </div>
            <div className="flex gap-2 justify-end mt-4">
              {isEditing && <button type="button" className="px-4 py-2 rounded text-xs font-medium border border-status-red-text text-status-red-text hover:bg-status-red-bg mr-auto" onClick={handleDelete}>Delete</button>}
              <Dialog.Close asChild><button type="button" className="px-4 py-2 rounded text-xs font-medium border border-border-primary bg-button-bg text-button-text hover:border-text-muted">Cancel</button></Dialog.Close>
              <button type="submit" className="px-4 py-2 rounded text-xs font-medium bg-accent border-accent text-white hover:opacity-90">{isEditing ? 'Save' : 'Add'}</button>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add rack-manager/src/components/Games/GameFormDialog.tsx
git commit -m "feat: add GameFormDialog with Radix Dialog"
```

---

### Task 7: Build Detail Components (SystemTab, BudgetTab, AggregatedRequirements)

**Files:**
- Modify: `rack-manager/src/components/Detail/SystemTab.tsx`
- Modify: `rack-manager/src/components/Detail/BudgetTab.tsx`
- Modify: `rack-manager/src/components/Detail/AggregatedRequirements.tsx`

- [ ] **Step 1: Update `SystemTab.tsx`** — remove CSS import, use Tailwind classes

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
      <div className="flex items-center gap-2.5 mb-4">
        <h3 className="text-base font-semibold">{device.name}</h3>
        <span className={`px-2 py-0.5 rounded-full text-[10px] ${
          device.system.status === 'active' ? 'bg-status-green-bg text-status-green-text' :
          device.system.status === 'planning' ? 'bg-status-amber-bg text-status-amber-text' :
          'bg-status-grey-bg text-status-grey-text'
        }`}>{device.system.status}</span>
        <span className="text-text-muted text-xs">{device.system.user}</span>
      </div>

      <AggregatedRequirements deviceId={deviceId} />

      <div className="text-[10px] uppercase tracking-widest text-text-muted mb-1.5">Components</div>
      <div className="flex flex-col gap-0.5 mb-4">
        {COMPONENT_LABELS.map(({ key, label }) => (
          <div key={key} className="flex justify-between items-center px-2.5 py-1.5 bg-bg-card border border-border-secondary rounded cursor-pointer transition-colors hover:border-accent" onClick={() => startEdit(key, device.system!.components[key])}>
            <span className="text-text-muted text-xs">{label}</span>
            {editingField === key ? (
              <input className="bg-bg-input border border-accent rounded px-1.5 py-0.5 text-text-primary text-xs text-right w-[200px] outline-none" value={editValue} onChange={(e) => setEditValue(e.target.value)} onBlur={() => saveEdit(key)} onKeyDown={(e) => { if (e.key === 'Enter') saveEdit(key); if (e.key === 'Escape') setEditingField(null); }} autoFocus onClick={(e) => e.stopPropagation()} />
            ) : (
              <span className={`text-xs ${device.system!.components[key] ? 'text-text-primary' : 'text-text-muted italic'}`}>{device.system!.components[key] || 'TBD'}</span>
            )}
          </div>
        ))}
      </div>

      <div className="text-[10px] uppercase tracking-widest text-text-muted mb-1.5 mt-4">Assigned Games</div>
      <div className="flex flex-col gap-1 mb-2">
        {assignedGames.length === 0 && <p className="text-text-muted text-xs">No games assigned</p>}
        {assignedGames.map((game) => (
          <div key={game.id} className="flex items-center gap-2 px-2.5 py-1.5 bg-bg-card border border-border-secondary rounded">
            <div className="w-9 h-12 rounded shrink-0" style={{ background: game.coverArt ? `url(${game.coverArt}) center/cover` : 'linear-gradient(135deg, #1a0a2e, #0a1a3a, #4a2a0a)' }} />
            <div className="flex-1">
              <div className="text-xs font-semibold">{game.name}</div>
              <div className="text-[9px] text-text-muted">{game.resolution}{game.storageGb ? ` · ${game.storageGb}GB` : ''}</div>
            </div>
            <button className="bg-transparent border-none text-text-faint text-lg px-1 leading-none hover:text-status-red-text" onClick={() => unassignGame(game.id, deviceId)}>×</button>
          </div>
        ))}
      </div>

      {unassignedGames.length > 0 && (
        <>
          <button className="w-full py-1.5 bg-bg-card border border-dashed border-border-dashed rounded text-text-muted text-[11px] hover:border-accent hover:text-accent" onClick={() => setShowAssigner(!showAssigner)}>+ Assign Game</button>
          {showAssigner && (
            <div className="bg-bg-card border border-border-primary rounded mt-1 shadow-md overflow-hidden">
              {unassignedGames.map((game) => (
                <div key={game.id} className="px-3 py-2 text-xs cursor-pointer border-b border-border-secondary last:border-b-0 hover:bg-bg-secondary hover:text-accent" onClick={() => { assignGame(game.id, deviceId); setShowAssigner(false); }}>{game.name}</div>
              ))}
            </div>
          )}
        </>
      )}

      {device.system.peripherals.length > 0 && (
        <>
          <div className="text-[10px] uppercase tracking-widest text-text-muted mb-1.5 mt-4">Peripherals</div>
          {device.system.peripherals.map((p, i) => (
            <div key={i} className="flex justify-between items-center px-2.5 py-1.5 bg-bg-card border border-border-secondary rounded"><span className="text-xs text-text-primary">{p}</span></div>
          ))}
        </>
      )}
    </div>
  );
}
```

- [ ] **Step 2: Update `BudgetTab.tsx`** — remove CSS import, use Tailwind

```tsx
import { useStore } from '../../store/store';

interface Props {
  deviceId: string;
}

export function BudgetTab({ deviceId }: Props) {
  const { devices } = useStore();
  const device = devices[deviceId];

  if (!device?.system || device.system.status !== 'planning') {
    return <div className="p-5"><p className="text-text-muted">Budget tracking is available for systems in "planning" status.</p></div>;
  }

  const { budget, spent, budgetItems } = device.system;

  return (
    <div className="p-5">
      <div className="flex items-center gap-2.5 mb-4">
        <h3 className="text-base font-semibold">{device.name}</h3>
        <span className="px-2 py-0.5 rounded-full text-[10px] bg-status-amber-bg text-status-amber-text">planning</span>
        <span className="text-text-muted text-xs">{device.system.user}</span>
      </div>

      {budget !== null && (
        <div className="mb-4">
          <div className="h-2 bg-bg-rack rounded-full overflow-hidden mb-1">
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
          <div className="text-[10px] uppercase tracking-widest text-text-muted mb-1.5 mt-4">Target Specs</div>
          <div className="text-[11px]">
            <div className="grid grid-cols-[1fr_1.5fr_0.8fr_0.8fr_0.8fr] gap-2 px-2.5 py-1.5 text-text-muted font-semibold uppercase text-[9px] tracking-wide border-b border-border-secondary">
              <span>Part</span><span>Target</span><span>Max (SEK)</span><span>Good Deal</span><span>Status</span>
            </div>
            {budgetItems.map((item, i) => (
              <div key={i} className="grid grid-cols-[1fr_1.5fr_0.8fr_0.8fr_0.8fr] gap-2 px-2.5 py-1.5 border-b border-border-secondary">
                <span>{item.part}</span><span>{item.target}</span><span>{item.maxSek}</span><span>{item.goodDealSek}</span>
                <span className={`capitalize ${item.status === 'looking' ? 'text-status-amber-text' : item.status === 'purchased' ? 'text-status-green-text' : 'text-blue-400'}`}>{item.status}</span>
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

- [ ] **Step 3: Update `AggregatedRequirements.tsx`** — remove CSS import, use Tailwind. Keep all computation logic unchanged.

```tsx
import { useStore } from '../../store/store';
import { getGpuTier, normalizeGpuName } from '../../data/gpu-tiers';
import { getCpuTier, normalizeCpuName } from '../../data/cpu-tiers';
import type { AggregatedRequirement, RequirementStatus, Game, Components } from '../../types';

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

export function computeAggregatedRequirements(games: Game[], components: Components): AggregatedRequirement[] {
  if (games.length === 0) return [];
  let highestGpu = ''; let highestGpuTier = -1;
  for (const game of games) { const tier = getGpuTier(game.requirements.recGpu); if (tier !== null && tier > highestGpuTier) { highestGpuTier = tier; highestGpu = normalizeGpuName(game.requirements.recGpu) || game.requirements.recGpu; } }
  let highestCpu = ''; let highestCpuTier = -1;
  for (const game of games) { const tier = getCpuTier(game.requirements.recCpu); if (tier !== null && tier > highestCpuTier) { highestCpuTier = tier; highestCpu = normalizeCpuName(game.requirements.recCpu) || game.requirements.recCpu; } }
  const highestRam = Math.max(...games.map((g) => g.requirements.recRam).filter((r) => r > 0), 0);
  const totalStorage = games.reduce((sum, g) => sum + (g.storageGb || 0), 0);
  const results: AggregatedRequirement[] = [];
  const gpu = compareHardware(components.gpu, highestGpu, getGpuTier, normalizeGpuName);
  results.push({ label: 'GPU', target: highestGpu || '—', actual: gpu.actual, status: highestGpu ? gpu.status : 'grey' });
  const cpu = compareHardware(components.cpu, highestCpu, getCpuTier, normalizeCpuName);
  results.push({ label: 'CPU', target: highestCpu || '—', actual: cpu.actual, status: highestCpu ? cpu.status : 'grey' });
  const ramActual = components.ram;
  let ramStatus: RequirementStatus = 'grey'; let ramDisplay = 'TBD';
  if (ramActual) {
    const match = ramActual.match(/(\d+)\s*GB/i);
    if (match && highestRam > 0) { const actualGb = parseInt(match[1], 10); ramDisplay = `${actualGb}GB`; if (actualGb >= highestRam) ramStatus = 'green'; else if (actualGb >= highestRam * 0.75) ramStatus = 'amber'; else ramStatus = 'red'; }
    else { ramDisplay = ramActual; }
  }
  results.push({ label: 'RAM', target: highestRam > 0 ? `${highestRam}GB` : '—', actual: ramDisplay, status: highestRam > 0 ? ramStatus : 'grey' });
  let storageStatus: RequirementStatus = 'grey'; let storageDisplay = 'TBD';
  if (components.storage) {
    const tbMatch = components.storage.match(/(\d+)\s*TB/i); const gbMatch = components.storage.match(/(\d+)\s*GB/i);
    let actualGb = 0;
    if (tbMatch) { actualGb = parseInt(tbMatch[1], 10) * 1000; storageDisplay = components.storage; }
    else if (gbMatch) { actualGb = parseInt(gbMatch[1], 10); storageDisplay = components.storage; }
    if (actualGb > 0 && totalStorage > 0) { if (actualGb >= totalStorage) storageStatus = 'green'; else if (actualGb >= totalStorage * 0.75) storageStatus = 'amber'; else storageStatus = 'red'; }
  }
  results.push({ label: 'Storage', target: totalStorage > 0 ? `${totalStorage}GB` : '—', actual: storageDisplay, status: totalStorage > 0 ? storageStatus : 'grey' });
  return results;
}

const STATUS_DOT: Record<string, string> = { green: 'bg-green-500', amber: 'bg-amber-500', red: 'bg-red-500', grey: 'bg-gray-400' };

interface Props { deviceId: string; }

export function AggregatedRequirements({ deviceId }: Props) {
  const { games, devices } = useStore();
  const device = devices[deviceId];
  if (!device?.system) return null;
  const assignedGames = Object.values(games).filter((g) => g.systemIds.includes(deviceId));
  const requirements = computeAggregatedRequirements(assignedGames, device.system.components);
  if (requirements.length === 0) return null;

  return (
    <div className="mb-4 p-3 bg-bg-card border border-border-secondary rounded-md">
      <div className="text-[10px] uppercase tracking-widest text-text-muted mb-1.5">Minimum Requirements (1440p 60fps)</div>
      <div className="flex flex-col gap-1">
        {requirements.map((req) => (
          <div key={req.label} className="grid grid-cols-[60px_1fr_1fr_8px] gap-2 items-center py-1 text-[11px]">
            <span className="text-text-muted font-semibold uppercase text-[9px]">{req.label}</span>
            <span className="text-text-secondary">{req.target}</span>
            <span className="text-text-primary">{req.actual}</span>
            <span className={`w-2 h-2 rounded-full ${STATUS_DOT[req.status]}`} />
          </div>
        ))}
      </div>
    </div>
  );
}
```

- [ ] **Step 4: Commit**

```bash
git add rack-manager/src/components/Detail/SystemTab.tsx rack-manager/src/components/Detail/BudgetTab.tsx rack-manager/src/components/Detail/AggregatedRequirements.tsx
git commit -m "feat: port detail components to Tailwind classes"
```

---

### Task 8: Build DetailSheet

**Files:**
- Create: `rack-manager/src/components/Detail/DetailSheet.tsx`

- [ ] **Step 1: Create `DetailSheet.tsx`**

Uses Radix Dialog. On mobile: bottom sheet. On desktop: right-side panel. Single component, responsive via Tailwind.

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
  const { exportData, importData } = useStore();
  const [activeTab, setActiveTab] = useState<'system' | 'budget'>('system');

  const device = selectedDeviceId ? devices[selectedDeviceId] : null;
  const isSystem = device?.type === 'system';
  const isOpen = !!selectedDeviceId;

  return (
    <Dialog.Root open={isOpen} onOpenChange={(open) => { if (!open) selectDevice(null); }}>
      <Dialog.Portal>
        {/* Mobile: backdrop overlay */}
        <Dialog.Overlay className="fixed inset-0 bg-black/40 z-50 md:hidden" />

        {/* Content: bottom sheet on mobile, side panel on desktop */}
        <Dialog.Content
          className="fixed z-50
            inset-x-0 bottom-0 h-[85vh] rounded-t-2xl
            md:inset-y-0 md:right-0 md:left-auto md:bottom-auto md:w-[400px] md:h-full md:rounded-none
            bg-bg-primary shadow-[0_-4px_24px_rgba(0,0,0,0.2)] md:shadow-[-4px_0_24px_rgba(0,0,0,0.15)] md:border-l md:border-border-primary
            flex flex-col
            data-[state=open]:animate-in data-[state=closed]:animate-out
            data-[state=open]:slide-in-from-bottom data-[state=closed]:slide-out-to-bottom
            md:data-[state=open]:slide-in-from-right md:data-[state=closed]:slide-out-to-right
            md:data-[state=open]:slide-in-from-bottom-0 md:data-[state=closed]:slide-out-to-bottom-0
          "
          onInteractOutside={(e) => {
            // On desktop, don't close when clicking the rack
            if (window.innerWidth >= 768) e.preventDefault();
          }}
        >
          <Dialog.Title className="sr-only">{device?.name || 'Device Details'}</Dialog.Title>

          {/* Handle / close bar */}
          <div className="flex items-center justify-center px-4 pt-3 pb-2 shrink-0 relative md:hidden">
            <div className="w-9 h-1 rounded-full bg-text-faint" />
          </div>
          <div className="hidden md:flex items-center justify-between px-4 py-3 shrink-0 border-b border-border-primary">
            <span className="text-sm font-semibold">{device?.name || ''}</span>
            <Dialog.Close className="w-8 h-8 rounded-full border border-border-primary bg-bg-card text-text-primary text-lg flex items-center justify-center hover:bg-bg-secondary">×</Dialog.Close>
          </div>

          {/* Mobile close button */}
          <Dialog.Close className="md:hidden absolute top-1.5 right-3 w-9 h-9 rounded-full border border-border-primary bg-bg-card text-text-primary text-xl flex items-center justify-center shadow-sm z-10">×</Dialog.Close>

          {/* Tab bar */}
          {isSystem && (
            <div className="flex border-b border-border-primary bg-tab-bg shrink-0">
              <button
                className={`px-4 py-2.5 text-xs border-b-2 transition-colors ${activeTab === 'system' ? 'text-tab-active border-accent font-semibold' : 'text-tab-inactive border-transparent'}`}
                onClick={() => setActiveTab('system')}
              >System</button>
              <button
                className={`px-4 py-2.5 text-xs border-b-2 transition-colors ${activeTab === 'budget' ? 'text-tab-active border-accent font-semibold' : 'text-tab-inactive border-transparent'}`}
                onClick={() => setActiveTab('budget')}
              >Budget</button>
            </div>
          )}

          {/* Scrollable content — single ScrollArea */}
          <ScrollArea.Root className="flex-1 min-h-0">
            <ScrollArea.Viewport className="h-full w-full">
              {selectedDeviceId && isSystem && activeTab === 'system' && <SystemTab deviceId={selectedDeviceId} />}
              {selectedDeviceId && isSystem && activeTab === 'budget' && <BudgetTab deviceId={selectedDeviceId} />}
              {selectedDeviceId && !isSystem && (
                <div className="p-5">
                  <p className="text-text-muted">{device?.name} is not a computer system.</p>
                  <div className="flex gap-2 mt-4 pt-4 border-t border-border-secondary">
                    <button className="px-4 py-2 rounded text-xs font-medium border border-border-primary bg-button-bg text-button-text hover:border-text-muted" onClick={exportData}>Export Data</button>
                    <label className="px-4 py-2 rounded text-xs font-medium border border-border-primary bg-button-bg text-button-text hover:border-text-muted cursor-pointer">
                      Import Data
                      <input type="file" accept=".json" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) { const r = new FileReader(); r.onload = () => { if (typeof r.result === 'string') importData(r.result); }; r.readAsText(f); } }} />
                    </label>
                  </div>
                </div>
              )}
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

- [ ] **Step 2: Commit**

```bash
git add rack-manager/src/components/Detail/DetailSheet.tsx
git commit -m "feat: add DetailSheet with Radix Dialog (responsive bottom sheet / side panel)"
```

---

### Task 9: Build App Shell and Wire Everything Together

**Files:**
- Modify: `rack-manager/src/components/App.tsx`

- [ ] **Step 1: Rewrite `App.tsx`**

The shell uses Radix Tabs as the root layout controller. Mobile-first with no nested scroll containers.

```tsx
import { useEffect } from 'react';
import { Tabs } from 'radix-ui';
import { useStore } from '../store/store';
import { NavBar } from './NavBar';
import { RackView } from './Rack/RackView';
import { GamesView } from './Games/GamesView';
import { DetailSheet } from './Detail/DetailSheet';

export function App() {
  const theme = useStore((s) => s.theme);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  return (
    <Tabs.Root defaultValue="rack" className="flex flex-col h-dvh overflow-hidden bg-bg-primary">
      <NavBar />
      <Tabs.Content value="rack" className="flex-1 min-h-0 flex bg-bg-secondary">
        <RackView />
      </Tabs.Content>
      <Tabs.Content value="games" className="flex-1 min-h-0 flex bg-bg-primary">
        <GamesView />
      </Tabs.Content>
      <DetailSheet />
    </Tabs.Root>
  );
}
```

- [ ] **Step 2: Verify build**

Run: `cd rack-manager && npx tsc --noEmit 2>&1`
Expected: No errors.

Run: `cd rack-manager && npx vite build 2>&1 | tail -5`
Expected: Build succeeds.

- [ ] **Step 3: Commit**

```bash
git add rack-manager/src/components/App.tsx
git commit -m "feat: rewrite App shell with Radix Tabs layout"
```

---

### Task 10: Delete Old Files

**Files:**
- Delete: `src/theme/variables.css`
- Delete: `src/components/Rack/RackPanel.css`
- Delete: `src/components/Rack/RackPanel.tsx`
- Delete: `src/components/Games/Games.css`
- Delete: `src/components/Detail/DetailPanel.css`
- Delete: `src/components/Detail/DetailPanel.tsx`
- Delete: `src/components/Detail/GamesTab.tsx`
- Delete: `src/components/Detail/MobileDetailSheet.css`
- Delete: `src/components/Detail/MobileDetailSheet.tsx`
- Delete: `src/components/GlobalNav.tsx`

- [ ] **Step 1: Remove old files**

```bash
cd rack-manager && rm -f \
  src/theme/variables.css \
  src/components/Rack/RackPanel.css \
  src/components/Rack/RackPanel.tsx \
  src/components/Games/Games.css \
  src/components/Detail/DetailPanel.css \
  src/components/Detail/DetailPanel.tsx \
  src/components/Detail/GamesTab.tsx \
  src/components/Detail/MobileDetailSheet.css \
  src/components/Detail/MobileDetailSheet.tsx \
  src/components/GlobalNav.tsx
```

- [ ] **Step 2: Remove empty `src/theme/` directory if empty**

```bash
rmdir rack-manager/src/theme 2>/dev/null || true
```

- [ ] **Step 3: Verify build still passes**

Run: `cd rack-manager && npx tsc --noEmit 2>&1`
Expected: No errors.

Run: `cd rack-manager && npx vite build 2>&1 | tail -5`
Expected: Build succeeds.

- [ ] **Step 4: Commit**

```bash
cd rack-manager
git add -A
git commit -m "chore: remove old CSS and replaced components"
```

---

### Task 11: Smoke Test and Fix

- [ ] **Step 1: Start dev server and verify**

Run: `cd rack-manager && npx vite 2>&1 &`

Check these on both desktop and mobile viewport:
1. Rack view renders with devices, rails, U numbers
2. Drag and drop works with auto-scroll
3. Games view shows game cards with cover art
4. Tapping a device opens the detail sheet
5. Detail sheet scrolls without double-scroll
6. Tab switching between Rack/Games works
7. Theme toggle works
8. Add Device / Add Game dialogs open and submit
9. No hover effects trigger on touch devices

- [ ] **Step 2: Fix any issues found**

Address TypeScript errors, missing classes, or layout issues.

- [ ] **Step 3: Final commit**

```bash
cd rack-manager && git add -A && git commit -m "fix: smoke test fixes for Radix + Tailwind rebuild"
```
