// Rack layout rule. U1 is the top row. Specified in docs/2026-12-16-rack-refactor-design.md, section 1.

export interface Placed {
  id: string;
  startU: number;
  uSize: number;
}
export type Layout = Placed[];

/** The devices that are in the rack. A device in storage has startU null. */
export function racked<T extends { startU: number | null }>(devices: Record<string, T> | T[]): (T & { startU: number })[] {
  return Object.values(devices).filter((d): d is T & { startU: number } => d.startU != null);
}

const byStart = (a: Placed, b: Placed) => a.startU - b.startU;

export function isValidLayout(layout: Layout, totalU: number): boolean {
  let cursor = 1;
  for (const d of [...layout].sort(byStart)) {
    if (!Number.isInteger(d.startU) || d.startU < cursor) return false;
    cursor = d.startU + d.uSize;
  }
  return cursor - 1 <= totalU;
}

/** The layout after moving `id` to `targetU`, or null if the target needs a push or leaves the rack. */
export function moveTo(layout: Layout, totalU: number, id: string, targetU: number): Layout | null {
  const dragged = layout.find((d) => d.id === id);
  if (!dragged) return null;
  const { startU: origin, uSize } = dragged;
  const sorted = [...layout].sort(byStart);
  const next = new Map<string, number>([[id, targetU]]);

  if (targetU > origin) {
    // Passed devices go above the dragged device, each as low as it can sit.
    let limit = targetU;
    for (const d of sorted.filter((o) => o.startU > origin && o.startU < targetU + uSize).reverse()) {
      limit = Math.min(d.startU, limit - d.uSize);
      next.set(d.id, limit);
    }
  } else if (targetU < origin) {
    // Mirror: passed devices go below, each as high as it can sit.
    let limit = targetU + uSize;
    for (const d of sorted.filter((o) => o.startU < origin && o.startU + o.uSize > targetU)) {
      const startU = Math.max(d.startU, limit);
      next.set(d.id, startU);
      limit = startU + d.uSize;
    }
  }

  const result = layout.map((d) => ({ ...d, startU: next.get(d.id) ?? d.startU }));
  return isValidLayout(result, totalU) ? result : null;
}

/** Every start position `id` can take, with the layout each one produces. */
export function validMoves(layout: Layout, totalU: number, id: string): Map<number, Layout> {
  const moves = new Map<number, Layout>();
  for (let u = 1; u <= totalU; u++) {
    const result = moveTo(layout, totalU, id, u);
    if (result) moves.set(u, result);
  }
  return moves;
}

/** The valid target nearest to `desiredU`; ties go to the target nearer the current position. */
export function nearestMove(layout: Layout, totalU: number, id: string, desiredU: number): Layout {
  const origin = layout.find((d) => d.id === id)?.startU ?? 0;
  let best = layout;
  let bestDistance = Infinity;
  for (const [u, result] of validMoves(layout, totalU, id)) {
    // The second term is below 0.5, so it only orders targets at equal distance from desiredU.
    const distance = Math.abs(u - desiredU) + Math.abs(u - origin) / (2 * totalU);
    if (distance < bestDistance) {
      best = result;
      bestDistance = distance;
    }
  }
  return best;
}

/** The next valid target above (-1) or below (1) the current position; the layout unchanged if none. */
export function stepMove(layout: Layout, totalU: number, id: string, direction: -1 | 1): Layout {
  const origin = layout.find((d) => d.id === id)?.startU ?? 0;
  const targets = [...validMoves(layout, totalU, id).keys()].filter((u) => (u - origin) * direction > 0);
  if (targets.length === 0) return layout;
  const target = direction > 0 ? Math.min(...targets) : Math.max(...targets);
  return moveTo(layout, totalU, id, target)!;
}

/** Repairs overlaps and out-of-rack devices: top-down in startU order; totalU grows if needed. */
export function normalizeLayout(layout: Layout, totalU: number): { layout: Layout; totalU: number } {
  let cursor = 1;
  const next = new Map<string, number>();
  for (const d of [...layout].sort(byStart)) {
    const startU = Math.max(Math.round(d.startU) || 1, cursor);
    next.set(d.id, startU);
    cursor = startU + d.uSize;
  }
  return {
    layout: layout.map((d) => ({ ...d, startU: next.get(d.id)! })),
    totalU: Math.max(totalU, cursor - 1),
  };
}

/** Slides every device toward U1, keeping order. */
export function compactLayout(layout: Layout): Layout {
  let cursor = 1;
  const next = new Map<string, number>();
  for (const d of [...layout].sort(byStart)) {
    next.set(d.id, cursor);
    cursor += d.uSize;
  }
  return layout.map((d) => ({ ...d, startU: next.get(d.id)! }));
}

/** Whether a device of `uSize` fits at `startU`, ignoring `ignoreId` (the device being resized). */
export function fitsAt(layout: Layout, totalU: number, startU: number, uSize: number, ignoreId?: string): boolean {
  const others = layout.filter((d) => d.id !== ignoreId);
  return isValidLayout([...others, { id: '\0candidate', startU, uSize }], totalU);
}

/** The first U where a device of `uSize` fits, or null. */
export function firstFit(layout: Layout, totalU: number, uSize: number): number | null {
  for (let u = 1; u <= totalU - uSize + 1; u++) {
    if (fitsAt(layout, totalU, u, uSize)) return u;
  }
  return null;
}

/** The free position for a new device of `uSize` nearest to `desiredU`, or null. Nothing else moves. */
export function nearestFit(layout: Layout, totalU: number, uSize: number, desiredU: number): number | null {
  let best: number | null = null;
  for (let u = 1; u <= totalU - uSize + 1; u++) {
    if (fitsAt(layout, totalU, u, uSize) && (best == null || Math.abs(u - desiredU) < Math.abs(best - desiredU))) best = u;
  }
  return best;
}

/** The last occupied U, or 0 for an empty rack. */
export function lastUsedU(layout: Layout): number {
  return Math.max(0, ...layout.map((d) => d.startU + d.uSize - 1));
}

/** Pointer position to the start U the user is asking for (unclamped; nearestMove clamps). */
export function pointerToU(clientY: number, grabOffsetY: number, gridTop: number, gridHeight: number, totalU: number): number {
  return Math.round((clientY - grabOffsetY - gridTop) / (gridHeight / totalU)) + 1;
}

/**
 * The U number printed on the rack. `startU` counts rows from the top; the printed numbers count
 * from the bottom, and a device is named by its lowest U.
 */
export function labelU(totalU: number, startU: number, uSize = 1): number {
  return totalU - startU - uSize + 2;
}
