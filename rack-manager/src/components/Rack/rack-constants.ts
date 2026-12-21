/**
 * Rack drawing constants, in SVG coordinate units so proportions hold at any viewport width.
 * One unit is about 1.1 mm. They follow the 19-inch standard: 482.6 mm across the rails, about
 * 440 mm of device face between the mounting ears, and 44.45 mm per U. So the rack is
 * 2 * RAIL_W + SVG_W = 440 units wide, and a device face of n U is SVG_W by contentHeight(n):
 * the shape of the real front panel without its ears.
 * server/generate-svg.mjs repeats SVG_W and contentHeight; keep them equal.
 */

export const RAIL_W = 20;       // one rail, covering a device's mounting ear
export const SVG_W = 400;       // device face width
export const U_H = 40.5;        // height of one U

/** Height of an n-U device drawing. */
export function contentHeight(uSize: number): number {
  return uSize * U_H;
}

/**
 * Padding around each device inside its rack cell, as a fraction of the rack's width (cqw) so it
 * scales with the zoom. Two devices' vertical paddings meet, so the side padding is twice the
 * vertical one: the space beside the rails equals the gap between devices, about 1px at the fit size.
 */
export const RACK_CELL_PADDING = 'max(0.5px, 0.15cqw) max(1px, 0.3cqw)';

/** Exploded view: gap between devices as a percentage of the rack's width. */
export const EXPLODE_GAP_CQW = 4;
/** Duration and easing shared by every rack motion. */
export const RACK_EASE = '450ms cubic-bezier(0.45, 0, 0.15, 1)';

/** A press becomes a drag once the pointer has moved this far, in px. */
export const DRAG_THRESHOLD_PX = 5;

/** Width of the drawing that follows the pointer between the rack and the Equipment drawer, in px. */
export const GHOST_W_PX = 260;
/**
 * A rack device moves only up and down until the pointer is DETACH_PX to the right of where the
 * drag began; then it leaves the rack and follows the pointer. It returns to the rack when the
 * pointer comes back within REATTACH_PX. Before that, it gives way sideways by PULL_RATIO.
 */
export const DETACH_PX = 110;
export const REATTACH_PX = 60;
export const PULL_RATIO = 0.25;
