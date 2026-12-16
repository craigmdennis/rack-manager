import { useRef, useState, type KeyboardEvent, type PointerEvent, type RefObject } from 'react';
import { type Layout, nearestMove, stepMove, pointerToU } from '../../lib/rack-layout';

const DRAG_THRESHOLD_PX = 5;

export interface RackDragState {
  id: string;
  /** Layout that a drop commits. */
  preview: Layout;
  /** Vertical offset of the dragged device from its committed position, in px. */
  offsetY: number;
  pxPerU: number;
}

interface Options {
  /** Committed layout. It does not change during a drag, so every preview is computed from it. */
  layout: Layout;
  totalU: number;
  gridRef: RefObject<HTMLElement | null>;
  onCommit: (layout: Layout) => void;
  onSelect: (id: string) => void;
}

/**
 * Vertical dragging of rack devices in whole-U steps. Spread `handlersFor(id)` on each device
 * element. The layout rule lives in lib/rack-layout.ts; this hook only maps pointer and key events
 * to it. The device element captures the pointer, so no document listeners are needed.
 */
export function useRackDrag({ layout, totalU, gridRef, onCommit, onSelect }: Options) {
  const [drag, setDrag] = useState<RackDragState | null>(null);
  const session = useRef<{ id: string; startX: number; startY: number; grabOffsetY: number; preview: Layout | null } | null>(null);

  const end = (commit: boolean) => {
    const s = session.current;
    session.current = null;
    setDrag(null);
    if (commit && s?.preview) onCommit(s.preview);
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
      };
    },

    onPointerMove(e: PointerEvent<HTMLElement>) {
      const s = session.current;
      const grid = gridRef.current;
      const device = layout.find((d) => d.id === id);
      if (!s || s.id !== id || !grid || !device) return;
      if (!s.preview && Math.hypot(e.clientX - s.startX, e.clientY - s.startY) < DRAG_THRESHOLD_PX) return;

      // Measured on every event so scrolling or resizing mid-drag cannot leave a stale value.
      // clientTop/clientHeight exclude the grid's border, which would skew pxPerU.
      const gridTop = grid.getBoundingClientRect().top + grid.clientTop;
      const gridHeight = grid.clientHeight;
      const pxPerU = gridHeight / totalU;

      s.preview = nearestMove(layout, totalU, id, pointerToU(e.clientY, s.grabOffsetY, gridTop, gridHeight, totalU));
      const top = Math.min(Math.max(e.clientY - s.grabOffsetY, gridTop), gridTop + gridHeight - device.uSize * pxPerU);
      setDrag({ id, preview: s.preview, offsetY: top - (gridTop + (device.startU - 1) * pxPerU), pxPerU });
    },

    onPointerUp() {
      const s = session.current;
      if (!s || s.id !== id) return; // cancelled with Escape while the button was still down
      if (s.preview) end(true);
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
        if (!session.current) onCommit(stepMove(layout, totalU, id, e.key === 'ArrowUp' ? -1 : 1));
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onSelect(id);
      }
    },
  });

  return { drag, handlersFor };
}
