import { useRef, useState, type KeyboardEvent, type PointerEvent, type RefObject } from 'react';
import { type Layout, nearestMove, stepMove, pointerToU } from '../../lib/rack-layout';
import { DETACH_PX, REATTACH_PX, PULL_RATIO, GHOST_W_PX } from './rack-constants';

const DRAG_THRESHOLD_PX = 5;

export interface RackDragState {
  id: string;
  /** Layout that a drop commits. */
  preview: Layout;
  /** Vertical offset of the dragged device from its committed position, in px. */
  offsetY: number;
  pxPerU: number;
  /** How far the device gives way sideways while it is still in the rack, in px. */
  pullX: number;
  /** The device has left the rack and follows the pointer as a ghost. */
  detached: boolean;
}

/** A drawing that follows the pointer outside the rack: its centre, in viewport px. */
export interface DragGhost {
  id: string;
  cx: number;
  cy: number;
  scale: number;
  rotate: number;
}

interface Options {
  /** Committed layout. It does not change during a drag, so every preview is computed from it. */
  layout: Layout;
  totalU: number;
  gridRef: RefObject<HTMLElement | null>;
  onCommit: (layout: Layout) => void;
  onSelect: (id: string) => void;
  /** Devices can be selected but not moved. */
  locked?: boolean;
  /** A device was pulled out of the rack to the right. */
  onDetach?: () => void;
  /** A device was released outside the rack: put it in storage. */
  onStore?: (id: string) => void;
  onGhost?: (ghost: DragGhost | null) => void;
}

/**
 * Vertical dragging of rack devices in whole-U steps. Spread `handlersFor(id)` on each device
 * element. The layout rule lives in lib/rack-layout.ts; this hook only maps pointer and key events
 * to it. The device element captures the pointer, so no document listeners are needed.
 */
export function useRackDrag({ layout, totalU, gridRef, onCommit, onSelect, locked, onDetach, onStore, onGhost }: Options) {
  const [drag, setDrag] = useState<RackDragState | null>(null);
  const session = useRef<{ id: string; startX: number; startY: number; grabOffsetY: number; preview: Layout | null; detached: boolean } | null>(null);

  const end = (commit: boolean) => {
    const s = session.current;
    session.current = null;
    setDrag(null);
    onGhost?.(null);
    if (s?.detached) {
      if (commit) onStore?.(s.id);
    } else if (commit && s?.preview) onCommit(s.preview);
  };

  const handlersFor = (id: string) => ({
    onPointerDown(e: PointerEvent<HTMLElement>) {
      if (e.button !== 0) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      // Focus is needed for the arrow keys; data-pointer hides the focus ring for a pointer focus.
      e.currentTarget.dataset.pointer = '';
      e.currentTarget.focus({ preventScroll: true });
      session.current = {
        id,
        startX: e.clientX,
        startY: e.clientY,
        grabOffsetY: e.clientY - e.currentTarget.getBoundingClientRect().top,
        preview: null,
        detached: false,
      };
    },

    onPointerMove(e: PointerEvent<HTMLElement>) {
      const s = session.current;
      const grid = gridRef.current;
      const device = layout.find((d) => d.id === id);
      if (locked || !s || s.id !== id || !grid || !device) return;
      if (!s.preview && Math.hypot(e.clientX - s.startX, e.clientY - s.startY) < DRAG_THRESHOLD_PX) return;

      // Measured on every event so scrolling or resizing mid-drag cannot leave a stale value.
      // clientTop/clientHeight exclude the grid's border, which would skew pxPerU.
      const gridTop = grid.getBoundingClientRect().top + grid.clientTop;
      const gridHeight = grid.clientHeight;
      const pxPerU = gridHeight / totalU;

      const dx = e.clientX - s.startX;
      if (onStore && !s.detached && dx > DETACH_PX) {
        s.detached = true;
        onDetach?.();
        // The ghost starts where the device is and moves to the pointer on the next event.
        const from = e.currentTarget.getBoundingClientRect();
        onGhost?.({ id, cx: from.left + from.width / 2, cy: from.top + from.height / 2, scale: from.width / GHOST_W_PX, rotate: 0 });
        setDrag({ id, preview: layout, offsetY: 0, pxPerU, pullX: 0, detached: true });
        return;
      }
      if (s.detached && dx < REATTACH_PX) {
        s.detached = false;
        onGhost?.(null);
      }
      if (s.detached) {
        onGhost?.({ id, cx: e.clientX, cy: e.clientY, scale: 1, rotate: 4 });
        return;
      }

      s.preview = nearestMove(layout, totalU, id, pointerToU(e.clientY, s.grabOffsetY, gridTop, gridHeight, totalU));
      const top = Math.min(Math.max(e.clientY - s.grabOffsetY, gridTop), gridTop + gridHeight - device.uSize * pxPerU);
      setDrag({ id, preview: s.preview, offsetY: top - (gridTop + (device.startU - 1) * pxPerU), pxPerU, pullX: onStore ? Math.max(0, dx) * PULL_RATIO : 0, detached: false });
    },

    onPointerUp() {
      const s = session.current;
      if (!s || s.id !== id) return; // cancelled with Escape while the button was still down
      if (s.preview || s.detached) end(true);
      else {
        session.current = null;
        onSelect(id);
      }
    },

    onPointerCancel: () => end(false),

    onBlur(e: { currentTarget: HTMLElement }) {
      delete e.currentTarget.dataset.pointer;
    },
    onKeyDown(e: KeyboardEvent<HTMLElement>) {
      if (e.key === 'Escape' && session.current) end(false);
      else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        e.preventDefault();
        if (!locked && !session.current) onCommit(stepMove(layout, totalU, id, e.key === 'ArrowUp' ? -1 : 1));
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onSelect(id);
      }
    },
  });

  return { drag, handlersFor };
}
