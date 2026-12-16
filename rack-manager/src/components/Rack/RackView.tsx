import React, { memo, useLayoutEffect, useRef, useState } from 'react';
import { ScrollArea } from 'radix-ui';
import { useStore } from '../../store/store';
import { RackDevice } from './RackDevice';
import { RailCell } from './RackRail';
import { RAIL_W, SVG_W, U_H, RACK_CELL_PADDING } from './rack-constants';
import { lastUsedU, racked } from '../../lib/rack-layout';
import { useRackDrag } from './useRackDrag';

// Dragging re-renders the grid on every pointer move; unchanged devices skip their SVG.
const MemoRackDevice = memo(RackDevice);

function RackGrid({ search }: { search: string }) {
  const totalU = useStore((s) => s.rack.totalU);
  const devices = useStore((s) => s.devices);
  const selectedDeviceId = useStore((s) => s.selectedDeviceId);
  const selectDevice = useStore((s) => s.selectDevice);
  const setLayout = useStore((s) => s.setLayout);

  const gridRef = useRef<HTMLDivElement>(null);
  // Top-to-bottom order, so Tab walks the rack in the order it is drawn.
  const layout = racked(devices).sort((a, b) => a.startU - b.startU);
  const { drag, handlersFor } = useRackDrag({ layout, totalU, gridRef, onCommit: setLayout, onSelect: selectDevice });

  const previewStartU = new Map(drag?.preview.map((d) => [d.id, d.startU]));
  const dragged = drag && devices[drag.id];
  const q = search.trim().toLowerCase();

  return (
    <div
      ref={gridRef}
      className={`grid overflow-hidden rounded select-none [&_svg]:select-none [&_svg]:pointer-events-none [-webkit-touch-callout:none] ${drag ? 'cursor-grabbing' : ''}`}
      style={{
        gridTemplateColumns: `${RAIL_W}fr ${SVG_W}fr ${RAIL_W}fr`,
        gridTemplateRows: `repeat(${totalU}, minmax(0, 1fr))`,
        aspectRatio: `${2 * RAIL_W + SVG_W} / ${totalU * U_H}`,
      }}
    >
      {Array.from({ length: totalU }, (_, i) => {
        const u = i + 1;
        return (
          <React.Fragment key={`rail-${u}`}>
            <RailCell uSize={1} startU={u} side="left" style={{ gridRow: u, gridColumn: 1 }} />
            <RailCell uSize={1} startU={u} side="right" style={{ gridRow: u, gridColumn: 3 }} />
          </React.Fragment>
        );
      })}

      {/* Where the dragged device lands on release. */}
      {drag && dragged && (
        <div
          aria-hidden="true"
          className="pointer-events-none rounded-sm outline-2 outline-dashed outline-accent -outline-offset-2"
          style={{
            gridRow: `${previewStartU.get(drag.id)} / span ${dragged.uSize}`,
            gridColumn: 2,
            margin: RACK_CELL_PADDING,
          }}
        />
      )}

      {/* Devices stay at their committed grid rows during a drag and move by transform only, so
          the grid never reflows mid-drag. */}
      {layout.map((device) => {
        const isDragged = drag?.id === device.id;
        const offsetY = !drag
          ? 0
          : isDragged
            ? drag.offsetY
            : ((previewStartU.get(device.id) ?? device.startU) - device.startU) * drag.pxPerU;
        const matchesSearch = !q
          || device.name.toLowerCase().includes(q)
          || device.productName.toLowerCase().includes(q);

        return (
          <div
            key={device.id}
            tabIndex={0}
            role="button"
            aria-label={`${device.name} - ${device.productName}, ${device.uSize}U at U${device.startU}. Arrow keys move it.`}
            aria-pressed={selectedDeviceId === device.id}
            className={`group relative touch-none rounded-sm [&[data-pointer]]:outline-hidden [&:focus-visible:not([data-pointer])]:outline-2 [&:focus-visible:not([data-pointer])]:outline-accent ${drag ? '' : 'cursor-grab'}`}
            style={{
              gridRow: `${device.startU} / span ${device.uSize}`,
              gridColumn: 2,
              opacity: matchesSearch ? 1 : 0.25,
              padding: RACK_CELL_PADDING,
              transform: offsetY ? `translateY(${offsetY}px)` : undefined,
              transition: drag && !isDragged ? 'transform 200ms ease-out' : undefined,
              zIndex: isDragged ? 2 : 1,
            }}
            {...handlersFor(device.id)}
          >
            <MemoRackDevice device={device} dimmed={selectedDeviceId !== device.id && layout.some((d) => d.id === selectedDeviceId)} />
          </div>
        );
      })}
    </div>
  );
}

export function RackView({ search }: { search: string }) {
  const rack = useStore((s) => s.rack);
  const devices = useStore((s) => s.devices);
  const selectedDeviceId = useStore((s) => s.selectedDeviceId);
  const selectedComponentId = useStore((s) => s.selectedComponentId);
  const creatingDevice = useStore((s) => s.creatingDevice);
  const creatingComponent = useStore((s) => s.creatingComponent);
  const startCreatingDevice = useStore((s) => s.startCreatingDevice);
  const setTotalU = useStore((s) => s.setTotalU);

  const [editingU, setEditingU] = useState(false);
  const [uInput, setUInput] = useState(String(rack.totalU));
  // Fit shows the whole rack in the visible height; zoomed uses the full 500px width and scrolls.
  const [zoomed, setZoomed] = useState(() => localStorage.getItem('rack-manager-rack-zoom') === 'in');
  function toggleZoom() {
    localStorage.setItem('rack-manager-rack-zoom', zoomed ? 'fit' : 'in');
    setZoomed(!zoomed);
  }
  // Width that makes the rack exactly as tall as the scroll area (100cqh) minus the header row (46px),
  // the padding (32px) and the grid border, with a little slack: 88px. The rack's shape is fixed: RAIL_W + SVG_W + RAIL_W wide, totalU * U_H tall.
  // Selecting a racked device zooms in on it; closing its panel returns to the chosen size.
  const focusedId = selectedDeviceId && devices[selectedDeviceId]?.startU != null ? selectedDeviceId : null;
  const zoomedIn = zoomed || focusedId != null;
  const viewportRef = useRef<HTMLDivElement>(null);
  const rackRef = useRef<HTMLDivElement>(null);
  // Where the rack sat after the last render, relative to its parent, and the scroll offset then.
  const resting = useRef<{ key: string; left: number; top: number; width: number; scroll: number } | null>(null);
  // The size and scroll position change in one step; the rack then animates from where it was to
  // where it is with a single transform, so nothing reflows during the motion.
  useLayoutEffect(() => {
    const viewport = viewportRef.current;
    const el = rackRef.current;
    if (!viewport || !el?.parentElement) return;
    const key = `${zoomedIn}:${focusedId}`;
    const prev = resting.current;
    const changed = prev != null && prev.key !== key;
    // Where an animation still running has the rack right now, so a new one starts from there.
    const moving = new DOMMatrixReadOnly(getComputedStyle(el).transform);
    if (changed) {
      el.getAnimations().forEach((a) => a.cancel());
      // role="button" limits the match to rack devices; the zoom toggle has aria-pressed too.
      const target = focusedId && viewport.querySelector('[role="button"][aria-pressed="true"]')?.getBoundingClientRect();
      const view = viewport.getBoundingClientRect();
      if (target) viewport.scrollTop += (target.top + target.height / 2) - (view.top + view.height / 2);
    }
    const rect = el.getBoundingClientRect();
    const parent = el.parentElement.getBoundingClientRect();
    const now = { key, left: rect.left - parent.left, top: rect.top - parent.top, width: rect.width, scroll: viewport.scrollTop };
    if (changed && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const from = `translate(${prev.left + moving.e - now.left}px, ${(prev.top - prev.scroll + moving.f) - (now.top - now.scroll)}px) scale(${(prev.width * moving.a) / now.width})`;
      // Same duration and easing as the parent's sideways shift for the detail panel.
      el.animate([{ transformOrigin: '0 0', transform: from }, { transformOrigin: '0 0', transform: 'none' }], { duration: 450, easing: 'cubic-bezier(0.45, 0, 0.15, 1)' });
    }
    resting.current = now;
  });
  // A selected device widens the rack to the space left of the detail panel (440px, md:w-110), with 24px each side.
  const fitWidth = `clamp(200px, calc((100cqh - 88px) * ${(2 * RAIL_W + SVG_W) / (rack.totalU * U_H)}), 500px)`;

  const layout = racked(devices);
  const stored = Object.values(devices).filter((d) => d.startU == null);
  const selectDevice = useStore((s) => s.selectDevice);
  const usedU = layout.reduce((sum, d) => sum + d.uSize, 0);
  // The rack cannot shrink past its lowest occupied U.
  const minTotalU = Math.max(1, lastUsedU(layout));

  function handleUSubmit() {
    const val = parseInt(uInput, 10);
    if (!isNaN(val) && val >= minTotalU && val <= 50) {
      setTotalU(val);
    } else {
      setUInput(String(rack.totalU));
    }
    setEditingU(false);
  }

  return (
    <ScrollArea.Root className="flex-1 min-h-0" style={{ containerType: 'size' }}>
      <ScrollArea.Viewport ref={viewportRef} className="h-full w-full" onScroll={(e) => { if (resting.current) resting.current.scroll = e.currentTarget.scrollTop; }}>
        <div className="px-5 pt-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] uppercase tracking-widest text-text-muted">
              {editingU ? (
                <form
                  className="inline-flex items-center gap-0.5"
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleUSubmit();
                  }}
                >
                  <input
                    type="number"
                    min={minTotalU}
                    max="50"
                    value={uInput}
                    onChange={(e) => setUInput(e.target.value)}
                    onBlur={handleUSubmit}
                    onKeyDown={(e) => {
                      if (e.key === 'Escape') {
                        setUInput(String(rack.totalU));
                        setEditingU(false);
                      }
                    }}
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
                  onClick={() => {
                    setUInput(String(rack.totalU));
                    setEditingU(true);
                  }}
                  aria-label={`Rack size: ${rack.totalU}U, ${usedU}U used. Click to edit`}
                >
                  {rack.totalU}U Rack — {usedU}U Used
                </button>
              )}
            </span>
            <button
              type="button"
              className="ml-auto px-3 py-1.5 rounded-full text-[11px] font-medium border border-border-primary bg-button-bg text-button-text hover:border-text-muted transition-colors"
              aria-pressed={zoomed}
              onClick={toggleZoom}
            >
              {zoomed ? 'Fit rack to window' : 'Zoom in'}
            </button>
            <button
              type="button"
              className="px-4 py-1.5 bg-accent border-none rounded-full text-white text-[11px] font-semibold hover:opacity-90 transition-opacity"
              onClick={() => startCreatingDevice()}
            >
              + Add Device
            </button>
          </div>
        </div>
        <div
          className={`flex flex-col items-center px-4 md:px-6 min-h-[calc(100%-46px)] before:flex-1 after:flex-1 before:content-[''] after:content-[''] transition-transform duration-[450ms] ease-[cubic-bezier(0.45,0,0.15,1)] ${zoomedIn ? 'py-8 md:py-12' : 'py-4'}`}
          style={{
            transform: (() => {
              const detailOpen = selectedDeviceId || creatingDevice;
              const componentOpen = selectedComponentId || creatingComponent;
              if (detailOpen && componentOpen) return 'translateX(-260px)';
              if (detailOpen) return 'translateX(-220px)';
              return 'translateX(0)';
            })(),
          }}
        >
          <div ref={rackRef} className="max-w-full" style={{ width: !zoomedIn ? fitWidth : selectedDeviceId || creatingDevice ? 'max(280px, calc(100cqw - 440px - 48px))' : 'calc(100cqw - 48px)' }}>
            <RackGrid search={search} />
            {stored.length > 0 && (
              <section className="mt-8" aria-label="Devices in storage">
                <h2 className="text-[10px] uppercase tracking-widest text-text-muted font-medium mb-2">In Storage</h2>
                <ul className="space-y-1.5">
                  {stored.map((d) => (
                    <li key={d.id}>
                      <button
                        type="button"
                        className={`w-full flex items-center justify-between gap-3 px-3 py-2 rounded-lg bg-bg-secondary text-left hover:bg-bg-card transition-colors focus-visible:outline-2 focus-visible:outline-accent ${selectedDeviceId === d.id ? 'outline-2 outline-accent' : ''}`}
                        onClick={() => selectDevice(d.id)}
                      >
                        <span className="text-[12px] font-medium text-text-primary truncate">{d.name}</span>
                        <span className="text-[11px] text-text-muted shrink-0">{d.productName} · {d.uSize}U</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        </div>
      </ScrollArea.Viewport>
      <ScrollArea.Scrollbar
        orientation="vertical"
        className="flex touch-none select-none p-0.5 transition-colors w-2.5 hover:bg-bg-secondary"
      >
        <ScrollArea.Thumb className="relative flex-1 rounded-full bg-border-primary" />
      </ScrollArea.Scrollbar>
    </ScrollArea.Root>
  );
}
