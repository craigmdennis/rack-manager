import React, { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ScrollArea } from 'radix-ui';
import { useStore } from '../../store/store';
import { RackDevice } from './RackDevice';
import { RailCell } from './RackRail';
import { RAIL_W, SVG_W, RACK_SPACING_PX } from './rack-constants';
import { buildRackSegments, type RackSegment } from '../../lib/rack-preview';
import { RackDragProvider } from './RackDragProvider';
import { useDragContext } from './RackDragContext';

function RackGridContent({ rackGridRef, search }: { rackGridRef: React.RefObject<HTMLDivElement | null>; search: string }) {
  const rack = useStore((s) => s.rack);
  const devices = useStore((s) => s.devices);
  const selectedDeviceId = useStore((s) => s.selectedDeviceId);
  const selectDevice = useStore((s) => s.selectDevice);
  const { draggedDeviceId, previewSlots, overlayStyle, onPointerDownDevice, setOverlayEl, pixelsPerU } = useDragContext();

  const segments = buildRackSegments(rack.slots, devices, rack.totalU);

  const previewStartUMap = new Map<string, number>();
  if (draggedDeviceId && previewSlots) {
    for (const slot of previewSlots) {
      previewStartUMap.set(slot.deviceId, slot.startU);
    }
  }

  return (
    <>
      <div
        ref={rackGridRef}
        className="grid border-y-2 border-rack-rail-bg rounded select-none [&_svg]:select-none [&_svg]:pointer-events-none [-webkit-touch-callout:none]"
        style={{
          gridTemplateColumns: `${RAIL_W}fr ${SVG_W}fr ${RAIL_W}fr`,
          gridTemplateRows: `repeat(${rack.totalU}, 1fr)`,
          overflow: draggedDeviceId ? 'visible' : 'hidden',
        }}
      >
        {/* Fixed rail columns: always render 1..totalU */}
        {Array.from({ length: rack.totalU }, (_, i) => {
          const u = i + 1;
          return (
            <React.Fragment key={`rail-${u}`}>
              <RailCell uSize={1} startU={u} side="left" style={{ gridRow: u, gridColumn: 1 }} />
              <RailCell uSize={1} startU={u} side="right" style={{ gridRow: u, gridColumn: 3 }} />
            </React.Fragment>
          );
        })}
        {/* Devices placed by grid row from their startU */}
        {segments
          .filter((s): s is Extract<RackSegment, { type: 'device' }> => s.type === 'device')
          .map((seg) => {
            const isBeingDragged = seg.device.id === draggedDeviceId;
            const previewU = previewStartUMap.get(seg.device.id);
            const offsetU = previewU != null ? previewU - seg.slot.startU : 0;
            const offsetPx = offsetU * pixelsPerU;
            const isDragging = draggedDeviceId != null;
            const q = search.trim().toLowerCase();
            const matchesSearch = !q
              || seg.device.name.toLowerCase().includes(q)
              || seg.device.productName.toLowerCase().includes(q);

            return (
              <div
                key={seg.device.id}
                style={{
                  gridRow: `${seg.slot.startU} / span ${seg.device.uSize}`,
                  gridColumn: 2,
                  opacity: isBeingDragged ? 0.4 : matchesSearch ? 1 : 0.25,
                  pointerEvents: isBeingDragged ? 'none' : 'auto',
                  padding: `${RACK_SPACING_PX / 2}px ${RACK_SPACING_PX}px`,
                  transform: offsetPx ? `translateY(${offsetPx}px)` : undefined,
                  transition: isDragging && !isBeingDragged ? 'transform 200ms ease-out' : undefined,
                  ...(isDragging && { position: 'relative' as const, zIndex: isBeingDragged ? 0 : 1 }),
                }}
                onPointerDown={(e) => onPointerDownDevice(e, seg.device.id)}
              >
                <RackDevice
                  device={seg.device}
                  isSelected={selectedDeviceId === seg.device.id}
                  onClick={() => !draggedDeviceId && selectDevice(seg.device.id)}
                />
              </div>
            );
          })}
      </div>

      {/* Drag overlay -- portal to body */}
      {draggedDeviceId && overlayStyle && createPortal(
        <div
          ref={setOverlayEl}
          style={{
            position: 'fixed',
            top: overlayStyle.top,
            left: overlayStyle.left,
            width: overlayStyle.width,
            height: overlayStyle.height,
            zIndex: 9999,
            pointerEvents: 'none',
            cursor: 'grabbing',
          }}
        >
          <RackDevice
            device={devices[draggedDeviceId]}
            isSelected={false}
            onClick={() => {}}
          />
        </div>,
        document.body,
      )}
    </>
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
  const moveDevice = useStore((s) => s.moveDevice);

  const rackGridRef = useRef<HTMLDivElement>(null);

  const [editingU, setEditingU] = useState(false);
  const [uInput, setUInput] = useState(String(rack.totalU));

  const usedU = rack.slots.reduce((sum, slot) => {
    const dev = devices[slot.deviceId];
    return sum + (dev ? dev.uSize : 0);
  }, 0);

  function handleUSubmit() {
    const val = parseInt(uInput, 10);
    if (!isNaN(val) && val >= usedU && val <= 50) {
      setTotalU(val);
    } else {
      setUInput(String(rack.totalU));
    }
    setEditingU(false);
  }

  return (
    <ScrollArea.Root className="flex-1 min-h-0">
      <ScrollArea.Viewport className="h-full w-full">
        <div className="p-5 pb-0">
          <div className="flex items-center justify-between mb-4">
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
                    min={usedU || 1}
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
              className="px-4 py-1.5 bg-accent border-none rounded-full text-white text-[11px] font-semibold hover:opacity-90 transition-opacity"
              onClick={() => startCreatingDevice()}
            >
              + Add Device
            </button>
          </div>
        </div>
        <div
          className="flex flex-col items-center px-4 py-8 md:px-6 md:py-12 min-h-full before:flex-1 after:flex-1 before:content-[''] after:content-[''] transition-transform duration-300 ease-out"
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
          <div className="w-full max-w-125">
            <RackDragProvider
              slots={rack.slots}
              devices={devices}
              totalU={rack.totalU}
              rackGridRef={rackGridRef}
              onDrop={(deviceId, targetU, dir) => moveDevice(deviceId, targetU, dir)}
            >
              <RackGridContent rackGridRef={rackGridRef} search={search} />
            </RackDragProvider>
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
