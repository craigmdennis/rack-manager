# UI Consistency & Polish Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Unify tab layouts, update sidebar icons, remove the rack card wrapper, and make rack holes transparent.

**Architecture:** Five independent changes across CSS tokens and three components — Sidebar icons, RackView header/card removal, RackRail hole fill, and GamesView confirmation. Each task commits independently.

**Tech Stack:** React, Tailwind v4, Radix UI, CSS custom properties

---

### Task 1: Update rack hole fill CSS tokens

**Files:**
- Modify: `rack-manager/src/index.css:104` (light theme `--rack-hole-fill`)
- Modify: `rack-manager/src/index.css:154` (dark theme `--rack-hole-fill`)

- [ ] **Step 1: Change light theme rack-hole-fill**

In `rack-manager/src/index.css`, change line 104:

```css
/* before */
--rack-hole-fill: #111111;

/* after */
--rack-hole-fill: #f0f2f7;
```

This matches `--bg-primary` in light mode so holes look transparent.

- [ ] **Step 2: Change dark theme rack-hole-fill**

In `rack-manager/src/index.css`, change line 154:

```css
/* before */
--rack-hole-fill: #000000;

/* after */
--rack-hole-fill: #12141a;
```

This matches `--bg-primary` in dark mode.

- [ ] **Step 3: Verify in browser**

Run: `cd rack-manager && npm run dev`

Open the app and check that rack mounting holes show the background color in both light and dark themes.

- [ ] **Step 4: Commit**

```bash
git add rack-manager/src/index.css
git commit -m "style: make rack holes transparent by matching bg-primary"
```

---

### Task 2: Remove rack card wrapper and restyle header

**Files:**
- Modify: `rack-manager/src/components/Rack/RackView.tsx`

- [ ] **Step 1: Remove card wrapper and restyle header to match GamesView**

In `rack-manager/src/components/Rack/RackView.tsx`, replace the content container and header (lines 170-200) with:

```tsx
<div className="flex flex-col items-center px-4 py-8 md:px-6 md:py-12 min-h-full before:flex-1 after:flex-1 before:content-[''] after:content-['']">
  <div className="w-full max-w-125">
    <div className="flex items-center justify-between mb-4">
      <span className="text-[10px] uppercase tracking-widest text-text-muted">
        {editingU ? (
          <form className="inline-flex items-center gap-0.5" onSubmit={(e) => { e.preventDefault(); handleUSubmit(); }}>
            <input
              type="number"
              min="1"
              max="50"
              value={uInput}
              onChange={(e) => setUInput(e.target.value)}
              onBlur={handleUSubmit}
              onKeyDown={(e) => { if (e.key === 'Escape') { setUInput(String(rack.totalU)); setEditingU(false); } }}
              autoFocus
              aria-label="Rack U size"
              className="w-7 bg-bg-secondary rounded text-[10px] uppercase tracking-widest text-text-muted font-medium text-center focus:outline-none [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none [-moz-appearance:textfield]"
            />
            <span>U Rack</span>
          </form>
        ) : (
          <button
            type="button"
            className="text-[10px] uppercase tracking-widest text-text-muted font-medium cursor-pointer hover:underline bg-transparent p-0 focus:outline-2 focus:outline-accent focus:outline-offset-2"
            onClick={() => { setUInput(String(rack.totalU)); setEditingU(true); }}
            aria-label={`Rack size: ${rack.totalU}U. Click to edit`}
          >
            {rack.totalU}U Rack
          </button>
        )}
      </span>
      <button
        className="px-4 py-1.5 bg-accent border-none rounded-full text-white text-[11px] font-semibold hover:opacity-90 transition-opacity"
        onClick={() => setShowAddDialog(true)}
      >
        + Add Device
      </button>
    </div>
    <div
      className="grid border-y-2 border-rack-rail-bg rounded overflow-hidden"
      style={{ gridTemplateColumns: `${RAIL_W}fr ${SVG_W}fr ${RAIL_W}fr` }}
    >
```

Key changes:
- Removed `bg-bg-card rounded-[14px] p-4 md:p-5 shadow-sm` wrapper div
- Header now uses `text-[10px] uppercase tracking-widest text-text-muted` to match GamesView
- Added `+ Add Device` pill button in the header (same style as `+ Add Game`)
- Input uses `w-7 bg-bg-secondary rounded` with matching font styles to prevent layout shift
- Added Escape key handler to revert edit
- Changed `mb-3` to `mb-4` to match GamesView spacing

- [ ] **Step 2: Remove "+ Add Device" label from empty slots**

In the same file, update the `DroppableEmpty` component (lines 14-27). Replace the button content:

```tsx
function DroppableEmpty({ id, onClick }: { id: string; onClick: () => void }) {
  const { setNodeRef, isOver } = useDroppable({ id });
  return (
    <div ref={setNodeRef} style={{ paddingBottom: TRAILING_GAP_PCT }}>
      <button
        style={{ aspectRatio: `${SVG_W} / ${U_H}` }}
        className={`rounded-sm flex items-center justify-center transition-opacity cursor-pointer bg-transparent w-full outline-1 outline-dashed -outline-offset-1 ${isOver ? 'opacity-80 outline-text-muted' : 'opacity-50 outline-border-dashed hover:opacity-80 hover:outline-text-muted'}`}
        onClick={onClick}
        aria-label="Empty slot - click to add device"
      />
    </div>
  );
}
```

Changes: removed the `<span>+ Add Device</span>` child, added `aria-label` for accessibility.

- [ ] **Step 3: Verify in browser**

Check:
- Rack has no white/dark card background — sits directly on page background
- Header shows "20U Rack" (or whatever U count) on the left, "+ Add Device" pill on the right
- Clicking the label enters edit mode with no layout shift
- Pressing Escape reverts, Enter/blur commits
- Empty slots show dashed outline only, no text
- Layout matches GamesView header pattern

- [ ] **Step 4: Commit**

```bash
git add rack-manager/src/components/Rack/RackView.tsx
git commit -m "style: remove rack card wrapper and unify header with games layout"
```

---

### Task 3: Update sidebar icons

**Files:**
- Modify: `rack-manager/src/components/Sidebar.tsx`

- [ ] **Step 1: Replace logo with "R" lettermark**

In `rack-manager/src/components/Sidebar.tsx`, replace the logo SVG (lines 11-15) with:

```tsx
<svg width="16" height="16" viewBox="0 0 16 16" fill="white">
  <path d="M4 14V2h5a3.5 3.5 0 0 1 .5 6.96L13 14h-2.8l-3.1-4.8H6.5V14H4Zm2.5-7h2.3a1.5 1.5 0 0 0 0-3H6.5v3Z" />
</svg>
```

This is a geometric "R" with a straight vertical stem, half-round bowl, and angled leg. The `fill="white"` renders on the blue `bg-accent` square.

- [ ] **Step 2: Replace rack tab icon with simpler version**

Replace the rack tab SVG (lines 24-32) with:

```tsx
<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
  <rect x="4" y="2" width="12" height="16" rx="2" />
  <line x1="7" y1="6" x2="13" y2="6" />
  <line x1="7" y1="10" x2="13" y2="10" />
  <line x1="7" y1="14" x2="13" y2="14" />
</svg>
```

Simpler: just a rounded rectangle with 3 horizontal lines, no circles.

- [ ] **Step 3: Verify in browser**

Check:
- Logo shows a white geometric "R" on the blue square
- Rack tab icon is a clean rectangle with 3 lines
- Games tab controller icon is unchanged
- All icons look crisp at sidebar size

- [ ] **Step 4: Commit**

```bash
git add rack-manager/src/components/Sidebar.tsx
git commit -m "style: update sidebar with R lettermark logo and simpler rack icon"
```

---

### Task 4: Final visual verification

- [ ] **Step 1: Cross-tab consistency check**

Switch between Rack and Games tabs and confirm:
- Both have `{count}` label on the left in `text-[10px] uppercase tracking-widest text-text-muted`
- Both have `+ Add ...` pill button on the right with identical styling
- Content padding is consistent (`p-5` for Games, `px-4 py-8` for Rack — Rack has the centered rack visualization so padding differs intentionally)

- [ ] **Step 2: Theme toggle check**

Toggle between light and dark themes. Confirm:
- Rack holes show page background color (not black)
- Rack has no card wrapper in either theme
- Sidebar icons render correctly in both themes

- [ ] **Step 3: Inline editor check**

Click the "20U Rack" label:
- Input appears with no layout jump
- Type a new number, press Enter — rack resizes
- Click the label again, press Escape — reverts to original value
- Click the label, click elsewhere (blur) — commits the value
