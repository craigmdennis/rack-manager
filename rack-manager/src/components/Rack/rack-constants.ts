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

/** Padding around each device inside its rack cell: a hairline between devices, 4px beside the rails. */
export const RACK_CELL_PADDING = '0.5px 4px';
