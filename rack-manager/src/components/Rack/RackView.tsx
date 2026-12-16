import React, { memo, useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { ScrollArea } from 'radix-ui';
import { useStore } from '../../store/store';
import { RackDevice } from './RackDevice';
import { RailCell } from './RackRail';
import { RAIL_W, SVG_W, U_H, RACK_CELL_PADDING, EXPLODE_GAP_CQW, RACK_EASE, GHOST_W_PX, contentHeight } from './rack-constants';
import { ViewHeader, headerBtn, headerPrimaryBtn } from '../ViewHeader';
import { SIDE_PANEL_W_PX, SIDE_PANEL_MOTION } from '../SideDrawer';
import { labelU, racked } from '../../lib/rack-layout';
import { useRackDrag, type DragGhost } from './useRackDrag';
import { EquipmentDrawer } from './EquipmentDrawer';
import { DeviceSVG } from '../SVG/generator';

// Dragging re-renders the grid on every pointer move; unchanged devices skip their SVG.
const MemoRackDevice = memo(RackDevice);

/**
 * The rack. Exploded (the header toggle): the rails slide out and fade, the devices spread apart, and
 * each device gets a label joined to it by an angled line that ends in a ring on the device.
 */
interface RackGridProps {
  search: string;
  exploded: boolean;
  gridRef: RefObject<HTMLDivElement | null>;
  /** Where a device dragged from the Equipment drawer would land. */
  incoming: { startU: number; uSize: number } | null;
  /** A device was pulled out of the rack toward the Equipment drawer. */
  onDetach: () => void;
  onGhost: (ghost: DragGhost | null) => void;
  onSelect: (id: string) => void;
  /** A rack device started or stopped being dragged. */
  onDragging: (active: boolean) => void;
}

function RackGrid({ search, exploded, gridRef, incoming, onDetach, onGhost, onSelect, onDragging }: RackGridProps) {
  const totalU = useStore((s) => s.rack.totalU);
  const devices = useStore((s) => s.devices);
  const selectedDeviceId = useStore((s) => s.selectedDeviceId);
  const setLayout = useStore((s) => s.setLayout);
  const updateDevice = useStore((s) => s.updateDevice);

  // Top-to-bottom order, so Tab walks the rack in the order it is drawn.
  const layout = racked(devices).sort((a, b) => a.startU - b.startU);
  const { drag, handlersFor } = useRackDrag({ layout, totalU, gridRef, onCommit: setLayout, onSelect, locked: exploded, onDetach, onGhost, onStore: (id) => updateDevice(id, { startU: null }) });

  const previewStartU = new Map(drag?.preview.map((d) => [d.id, d.startU]));
  const dragging = drag != null;
  useEffect(() => onDragging(dragging), [dragging, onDragging]);
  const dragged = drag && devices[drag.id];
  // The dashed outline: where the dragged device lands, from the rack or from the drawer.
  const landing = drag && dragged && !drag.detached ? { startU: previewStartU.get(drag.id) ?? dragged.startU, uSize: dragged.uSize } : incoming;
  const q = search.trim().toLowerCase();

  return (
    <div
      ref={gridRef}
      className={`grid select-none [&_svg]:select-none [&_svg]:pointer-events-none [-webkit-touch-callout:none] ${drag ? 'cursor-grabbing' : ''}`}
      style={{
        gridTemplateColumns: `${RAIL_W}fr ${SVG_W}fr ${RAIL_W}fr`,
        gridTemplateRows: `repeat(${totalU}, minmax(0, 1fr))`,
        aspectRatio: `${2 * RAIL_W + SVG_W} / ${totalU * U_H}`,
        // Room for the gaps: the devices spread by translate, which takes no space of its own.
        marginBottom: `${exploded ? Math.max(0, layout.length - 1) * EXPLODE_GAP_CQW : 0}cqw`,
      }}
    >
      {Array.from({ length: totalU }, (_, i) => {
        const u = i + 1;
        const radius = u === 1 ? '4px 4px 0 0' : u === totalU ? '0 0 4px 4px' : undefined;
        const rail = (side: -1 | 1): React.CSSProperties => ({
          gridRow: u,
          gridColumn: side < 0 ? 1 : 3,
          borderRadius: radius,
          opacity: exploded ? 0 : 1,
          transform: exploded ? `translateX(${side * 150}%)` : undefined,
          transition: `transform ${RACK_EASE}, opacity ${RACK_EASE}`,
        });
        return (
          <React.Fragment key={`rail-${u}`}>
            <RailCell uSize={1} firstLabel={labelU(totalU, u)} side="left" style={rail(-1)} />
            <RailCell uSize={1} firstLabel={labelU(totalU, u)} side="right" style={rail(1)} />
          </React.Fragment>
        );
      })}

      {/* Where the dragged device lands on release. */}
      {landing && (
        <div
          aria-hidden="true"
          className="pointer-events-none rounded-sm outline-2 outline-dashed outline-accent -outline-offset-2"
          style={{
            gridRow: `${landing.startU} / span ${landing.uSize}`,
            gridColumn: 2,
            margin: RACK_CELL_PADDING,
          }}
        />
      )}

      {/* Devices stay at their committed grid rows during a drag and move by transform only, so
          the grid never reflows mid-drag. */}
      {layout.map((device, index) => {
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
            aria-label={`${device.name} - ${device.productName}, ${device.uSize}U at U${labelU(totalU, device.startU, device.uSize)}. Arrow keys move it.`}
            aria-pressed={selectedDeviceId === device.id}
            className={`group relative touch-none rounded-sm [&[data-pointer]]:outline-hidden [&:focus-visible:not([data-pointer])]:outline-2 [&:focus-visible:not([data-pointer])]:outline-accent ${drag ? '' : exploded ? 'cursor-pointer' : 'cursor-grab'}`}
            style={{
              gridRow: `${device.startU} / span ${device.uSize}`,
              gridColumn: 2,
              // A detached device is drawn by the ghost at the pointer.
              opacity: isDragged && drag.detached ? 0 : matchesSearch ? 1 : 0.25,
              padding: RACK_CELL_PADDING,
              transform: offsetY || (isDragged && drag.pullX) ? `translate(${isDragged ? drag.pullX : 0}px, ${offsetY}px)` : undefined,
              // The spread uses `translate`, so it animates apart from the drag's `transform`.
              translate: `0 ${exploded ? index * EXPLODE_GAP_CQW : 0}cqw`,
              transition: `translate ${RACK_EASE}${drag && !isDragged ? ', transform 200ms ease-out' : ''}`,
              zIndex: isDragged ? 2 : 1,
            }}
            {...handlersFor(device.id)}
          >
            <MemoRackDevice device={device} dimmed={selectedDeviceId !== device.id && layout.some((d) => d.id === selectedDeviceId)} />
            {/* Label, underline, angled line and ring. Labels alternate sides, so two neighbours'
                text never meets. The ring sits 24px inside the cell's edge; the line leaves it at
                35 degrees and meets the underline 6px inside that edge. */}
            {(() => {
              const left = index % 2 === 1;
              const side = left ? 'right' : 'left'; // the CSS property that measures from the far edge
              return (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0"
                  style={{ opacity: exploded ? 1 : 0, transition: exploded ? 'opacity 300ms 250ms' : 'opacity 150ms' }}
                >
                  <span className="absolute size-3 -translate-y-1/2 rounded-full border-[1.5px] border-accent bg-accent/25" style={{ [side]: 'calc(100% - 30px)', top: '50%' }} />
                  <span className={`absolute h-px w-4 bg-accent ${left ? 'origin-right' : 'origin-left'}`} style={{ [side]: 'calc(100% - 19.1px)', top: 'calc(50% - 3.9px)', rotate: left ? '35deg' : '-35deg' }} />
                  <span className={`absolute min-w-40 whitespace-nowrap border-b border-accent pb-0.5 leading-tight ${left ? 'pr-4 text-right [&>span]:ml-auto' : 'pl-4'}`} style={{ [side]: 'calc(100% - 6px)', bottom: 'calc(50% + 12.6px)' }}>
                    <span className="block max-w-44 truncate text-[12px] font-semibold text-text-primary">{device.name}</span>
                    <span className="block max-w-44 truncate text-[10px] text-text-muted">{device.productName} · {device.uSize}U · U{labelU(totalU, device.startU, device.uSize)}</span>
                  </span>
                </div>
              );
            })()}
          </div>
        );
      })}
    </div>
  );
}

export function RackView({ search, onSearchChange }: { search: string; onSearchChange: (value: string) => void }) {
  const rack = useStore((s) => s.rack);
  const devices = useStore((s) => s.devices);
  const selectedDeviceId = useStore((s) => s.selectedDeviceId);
  const selectedComponentId = useStore((s) => s.selectedComponentId);
  const creatingDevice = useStore((s) => s.creatingDevice);
  const creatingComponent = useStore((s) => s.creatingComponent);
  const startCreatingDevice = useStore((s) => s.startCreatingDevice);
  const setTotalU = useStore((s) => s.setTotalU);

  const updateDevice = useStore((s) => s.updateDevice);
  const gridRef = useRef<HTMLDivElement>(null);
  // Exploded view: the rails slide out, the devices spread apart and each gets a label.
  const [exploded, setExploded] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  // The drawing that follows the pointer during a drag between the rack and the Equipment drawer.
  const [ghost, setGhost] = useState<DragGhost | null>(null);
  const [rackDragging, setRackDragging] = useState(false);
  const [incoming, setIncoming] = useState<{ startU: number; uSize: number } | null>(null);
  const [editingU, setEditingU] = useState(false);
  const [uInput, setUInput] = useState(String(rack.totalU));
  // Fit shows the whole rack in the visible height; zoomed uses the full 500px width and scrolls.
  const [zoomed, setZoomed] = useState(() => localStorage.getItem('rack-manager-rack-zoom') === 'in');
  // The exploded view always shows the whole rack. Zooming in, by the button or by selecting a
  // device, ends it.
  function toggleZoom() {
    const next = exploded || !zoomed;
    localStorage.setItem('rack-manager-rack-zoom', next ? 'in' : 'fit');
    setZoomed(next);
    setExploded(false);
  }
  // Width that makes the rack exactly as tall as the scroll area (100cqh) minus the header row (46px),
  // the padding (32px) and the grid border, with a little slack: 88px. The rack's shape is fixed: RAIL_W + SVG_W + RAIL_W wide, totalU * U_H tall.
  // Selecting a racked device zooms in on it; closing its panel returns to the chosen size.
  const focusedId = selectedDeviceId && devices[selectedDeviceId]?.startU != null ? selectedDeviceId : null;
  const zoomedIn = !exploded && (zoomed || focusedId != null);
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
    const key = `${zoomedIn}:${focusedId}:${exploded}:${drawerOpen}`;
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
    // A render while an animation runs measures the rack mid-flight, so the animation's own
    // transform is taken out. Cancelled above when the key changed, so it is the identity then.
    const live = new DOMMatrixReadOnly(getComputedStyle(el).transform);
    const now = { key, left: rect.left - live.e - parent.left, top: rect.top - live.f - parent.top, width: rect.width / live.a, scroll: viewport.scrollTop };
    if (changed && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const from = `translate(${prev.left + moving.e - now.left}px, ${(prev.top - prev.scroll + moving.f) - (now.top - now.scroll)}px) scale(${(prev.width * moving.a) / now.width})`;
      // Same duration and easing as the parent's sideways shift for the detail panel.
      el.animate([{ transformOrigin: '0 0', transform: from }, { transformOrigin: '0 0', transform: 'none' }], { duration: 450, easing: 'cubic-bezier(0.45, 0, 0.15, 1)' });
    }
    resting.current = now;
  });
  // A selected device widens the rack to the space left of the detail panel (440px, md:w-110), with 24px each side.
  const layout = racked(devices);
  // The fit width ignores the exploded gaps: the devices keep their width and the taller rack scrolls.
  const heightPerWidth = (rack.totalU * U_H) / (2 * RAIL_W + SVG_W);
  const detailOpen = Boolean(selectedDeviceId || creatingDevice);
  // The device panel covers the drawer, so the drawer takes no extra room while the panel is open.
  const reserve = drawerOpen && !detailOpen ? SIDE_PANEL_W_PX : 0;
  const fitWidth = `clamp(200px, min(calc((100cqh - 88px) / ${heightPerWidth}), calc(100cqw - 48px - ${reserve}px)), 500px)`;
  const stored = Object.values(devices).filter((d) => d.startU == null);
  const selectDevice = useStore((s) => s.selectDevice);
  const usedU = layout.reduce((sum, d) => sum + d.uSize, 0);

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
    <div className="relative flex-1 min-w-0 min-h-0 flex overflow-hidden">
    <ScrollArea.Root className="flex-1 min-h-0" style={{ containerType: 'size' }}>
      <ScrollArea.Viewport ref={viewportRef} className="h-full w-full" onScroll={(e) => { if (resting.current) resting.current.scroll = e.currentTarget.scrollTop; }}>
        {/* The open drawer covers the right edge, so the header moves clear of it. */}
        <ViewHeader
          className={`transition-[margin] ${SIDE_PANEL_MOTION}`}
          style={{ marginRight: drawerOpen ? SIDE_PANEL_W_PX : 0 }}
          search={search}
          onSearchChange={onSearchChange}
          searchPlaceholder="Filter devices..."
          label={
            <>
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
                    min="1"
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
            </>
          }
        >
          <button type="button" className={headerBtn} aria-pressed={exploded} onClick={() => setExploded(!exploded)}>
            Exploded view
          </button>
          <button type="button" className={headerBtn} aria-pressed={zoomed && !exploded} onClick={toggleZoom}>
            {zoomed && !exploded ? 'Fit rack to window' : 'Zoom in'}
          </button>
          <button type="button" className={headerBtn} aria-pressed={drawerOpen} onClick={() => setDrawerOpen(!drawerOpen)}>
            Equipment · {stored.length}
          </button>
          <button type="button" className={headerPrimaryBtn} onClick={() => startCreatingDevice()}>
            + Add Device
          </button>
        </ViewHeader>
        <div
          className={`flex flex-col items-center px-4 md:px-6 min-h-[calc(100%-46px)] before:flex-1 after:flex-1 before:content-[''] after:content-[''] transition-transform duration-[450ms] ease-[cubic-bezier(0.45,0,0.15,1)] ${zoomedIn ? 'py-8 md:py-12' : 'py-4'}`}
          style={{
            transform: (() => {
              const componentOpen = selectedComponentId || creatingComponent;
              // Half the drawer's width, so the rack stays centred in the room left of the drawer.
              return `translateX(${-(detailOpen ? (componentOpen ? 260 : 220) : 0) - reserve / 2}px)`;
            })(),
          }}
        >
          {/* A container, so the exploded gaps can be a fraction of the rack's width (cqw). */}
          <div ref={rackRef} className="max-w-full" style={{ containerType: 'inline-size', width: !zoomedIn ? fitWidth : selectedDeviceId || creatingDevice ? `max(280px, calc(100cqw - ${SIDE_PANEL_W_PX}px - 48px - ${reserve}px))` : `calc(100cqw - 48px - ${reserve}px)` }}>
            <RackGrid search={search} exploded={exploded} gridRef={gridRef} incoming={incoming} onDetach={() => setDrawerOpen(true)} onGhost={setGhost} onSelect={(id) => { selectDevice(id); setExploded(false); }} onDragging={setRackDragging} />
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
    <EquipmentDrawer
      open={drawerOpen}
      onClose={() => setDrawerOpen(false)}
      devices={stored}
      armed={rackDragging}
      receiving={ghost != null && devices[ghost.id]?.startU != null}
      locked={exploded}
      layout={layout}
      totalU={rack.totalU}
      gridRef={gridRef}
      onSelect={selectDevice}
      onGhost={setGhost}
      onTarget={setIncoming}
      onPlace={(id, startU) => updateDevice(id, { startU })}
    />
    {/* Fixed and outside the rack's transformed wrappers, so it is positioned in the viewport. */}
    {ghost && devices[ghost.id] && (() => {
      const d = devices[ghost.id];
      const h = (GHOST_W_PX * contentHeight(d.uSize)) / SVG_W;
      return (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed left-0 top-0 z-50 overflow-hidden rounded-sm shadow-[0_8px_24px_rgba(0,0,0,0.35)] [&_svg]:block [&_svg]:w-full [&_svg]:h-full"
          // The short transition makes the drawing trail the pointer slightly, as if it had weight.
          style={{ width: GHOST_W_PX, height: h, transform: `translate(${ghost.cx - GHOST_W_PX / 2}px, ${ghost.cy - h / 2}px) scale(${ghost.scale}) rotate(${ghost.rotate}deg)`, transition: 'transform 160ms ease-out' }}
        >
          <DeviceSVG name={d.name} productName={d.productName} uSize={d.uSize} templateId={d.templateId} />
        </div>
      );
    })()}
    </div>
  );
}
