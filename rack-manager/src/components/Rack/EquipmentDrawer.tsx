import { useRef, type PointerEvent, type RefObject } from 'react';
import type { Device } from '../../types';
import { type Layout, nearestFit, pointerToU } from '../../lib/rack-layout';
import { DeviceSVG } from '../SVG/generator';
import { SideDrawer } from '../SideDrawer';
import { DRAG_THRESHOLD_PX, GHOST_W_PX, RAIL_W, SVG_W, contentHeight } from './rack-constants';
import type { DragGhost } from './useRackDrag';

interface EquipmentDrawerProps {
  open: boolean;
  onClose: () => void;
  /** Devices in storage. */
  devices: Device[];
  /** A rack device is being dragged. */
  armed: boolean;
  /** The dragged rack device has left the rack: releasing it stores it. */
  receiving: boolean;
  /** Devices can be opened but not dragged into the rack. */
  locked: boolean;
  layout: Layout;
  totalU: number;
  gridRef: RefObject<HTMLElement | null>;
  onSelect: (id: string) => void;
  onGhost: (ghost: DragGhost | null) => void;
  /** Where a dragged device would land in the rack, or null. */
  onTarget: (target: { startU: number; uSize: number } | null) => void;
  onPlace: (id: string, startU: number) => void;
}

/**
 * Devices that are not in the rack, each with its drawing. Drag one onto the rack to place it at the
 * nearest free position; drag a rack device to the right to put it here.
 */
export function EquipmentDrawer({ open, onClose, devices, armed, receiving, locked, layout, totalU, gridRef, onSelect, onGhost, onTarget, onPlace }: EquipmentDrawerProps) {
  const session = useRef<{ id: string; startX: number; startY: number; moved: boolean; target: number | null } | null>(null);

  const end = () => {
    session.current = null;
    onGhost(null);
    onTarget(null);
  };

  const handlersFor = (device: Device) => ({
    onPointerDown(e: PointerEvent<HTMLElement>) {
      if (e.button !== 0) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      session.current = { id: device.id, startX: e.clientX, startY: e.clientY, moved: false, target: null };
    },
    onPointerMove(e: PointerEvent<HTMLElement>) {
      const s = session.current;
      const grid = gridRef.current;
      if (locked || !s || s.id !== device.id || !grid) return;
      if (!s.moved) {
        if (Math.hypot(e.clientX - s.startX, e.clientY - s.startY) < DRAG_THRESHOLD_PX) return;
        s.moved = true;
        // The ghost starts on the drawing and moves to the pointer on the next event.
        const from = (e.currentTarget.querySelector('[data-drawing]') ?? e.currentTarget).getBoundingClientRect();
        onGhost({ id: device.id, cx: from.left + from.width / 2, cy: from.top + from.height / 2, scale: from.width / GHOST_W_PX, rotate: 0 });
        return;
      }
      const rack = grid.getBoundingClientRect();
      const over = e.clientX >= rack.left && e.clientX <= rack.right;
      const pxPerU = rack.height / totalU;
      // The pointer holds the device by its middle.
      s.target = over ? nearestFit(layout, totalU, device.uSize, pointerToU(e.clientY, (device.uSize * pxPerU) / 2, rack.top, rack.height, totalU)) : null;
      onTarget(s.target != null ? { startU: s.target, uSize: device.uSize } : null);
      // Over the rack the ghost takes the size it will have there.
      const faceWidth = (rack.width * SVG_W) / (2 * RAIL_W + SVG_W);
      onGhost({ id: device.id, cx: e.clientX, cy: e.clientY, scale: over ? faceWidth / GHOST_W_PX : 1, rotate: over ? 0 : 4 });
    },
    onPointerUp() {
      const s = session.current;
      if (!s || s.id !== device.id) return;
      if (!s.moved) onSelect(device.id);
      else if (s.target != null) onPlace(device.id, s.target);
      end();
    },
    onPointerCancel: end,
    onKeyDown(e: { key: string; preventDefault: () => void }) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onSelect(device.id);
      }
    },
  });

  return (
    <SideDrawer open={open} onClose={onClose} title="Equipment" count={devices.length} armed={armed} highlighted={receiving} dropHint="Drag a rack device here to store it">
      {devices.length === 0 ? (
        <p className="text-[11px] text-text-muted">Nothing in storage. Drag a device from the rack to the right to put it here.</p>
      ) : (
        <ul className="space-y-4">
          {devices.map((d) => (
            <li key={d.id}>
              <div
                role="button"
                tabIndex={0}
                aria-label={`${d.name} - ${d.productName}, ${d.uSize}U, in storage. Drag it onto the rack.`}
                className={`touch-none select-none rounded focus-visible:outline-2 focus-visible:outline-accent ${locked ? 'cursor-pointer' : 'cursor-grab'}`}
                {...handlersFor(d)}
              >
                <div data-drawing className="pointer-events-none overflow-hidden rounded-sm [&_svg]:block [&_svg]:w-full [&_svg]:h-full" style={{ aspectRatio: `${SVG_W} / ${contentHeight(d.uSize)}` }}>
                  <DeviceSVG name={d.name} productName={d.productName} uSize={d.uSize} templateId={d.templateId} mount={d.mount} />
                </div>
                <span className="mt-1.5 block truncate text-[12px] font-medium text-text-primary">{d.name}</span>
                <span className="block truncate text-[11px] text-text-muted">{d.productName} · {d.uSize}U</span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </SideDrawer>
  );
}
