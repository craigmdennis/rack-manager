/**
 * Rack layout constants — single source of truth.
 *
 * Everything is in SVG coordinate units so proportions hold at any viewport width.
 *
 *   CELL_H  = U_H + U_GAP
 *   ┌─────────────────────┐
 *   │  device content (U_H)│  ← SVG viewBox height per U
 *   ├─────────────────────┤
 *   │  gap (U_GAP)         │  ← proportional spacing
 *   └─────────────────────┘
 *
 * Rail viewBox height  = totalU × CELL_H
 * Device SVG viewBox   = SVG_W × (uSize × U_H)     ← set by templates, unchanged
 * Device wrapper gap    = gapPct(uSize) padding-bottom
 *
 * The gap is a CSS padding-bottom expressed as a percentage of the element's
 * width.  Because %-padding is always relative to width, it scales with the
 * container and stays proportional to the SVG coordinate system.
 *
 * Multi-U devices get uSize × the base gap so that every U in the device
 * maps to one CELL_H in the rail — keeping alignment perfect.
 */

export const RAIL_W = 28;        // rail width (SVG units)
export const SVG_W = 400;       // device SVG coordinate width
export const U_H = 44;          // device content height per U (SVG units)
export const U_GAP = 4;         // gap per U (SVG units)  — 1% of width
export const CELL_H = U_H + U_GAP;

/** Device content height including internal gaps between U positions */
export function contentHeight(uSize: number): number {
  return uSize * CELL_H - U_GAP;
}

/** Uniform spacing (px) used for gap between items and inset padding around the device column */
export const RACK_SPACING_PX = 3;

/** Trailing gap as CSS padding-bottom percentage (always 1 × U_GAP, between devices) */
export const TRAILING_GAP_PCT = `${(U_GAP / SVG_W) * 100}%`;

/** Equal inset padding for the device column (top, bottom, left, right) */
export const RACK_INSET_PCT = TRAILING_GAP_PCT;
