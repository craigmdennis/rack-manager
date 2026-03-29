import { RAIL_W, U_H, CELL_H } from './rack-constants';

interface Props {
  totalU: number;
  side: 'left' | 'right';
}

interface SegmentProps {
  uSize: number;
  startU: number;
  side: 'left' | 'right';
}

const HOLE_SIZE = 4;

/**
 * Per-device rail segment (Bug 4: must be per-device grid segment, not one stretched SVG).
 * Renders exactly `uSize` U-positions of rail, with labels starting at `startU`.
 */
export function RackRailSegment({ uSize, startU, side }: SegmentProps) {
  const viewH = uSize * CELL_H;
  const holeX = side === 'left' ? RAIL_W - HOLE_SIZE - 4 : 4;

  return (
    <svg
      className="block w-full h-full"
      viewBox={`0 0 ${RAIL_W} ${viewH}`}
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <rect x="0" y="0" width={RAIL_W} height={viewH} fill="var(--rack-rail-bg)" />
      {Array.from({ length: uSize }, (_, i) => {
        const cellTop = i * CELL_H;
        const uTop = cellTop;
        const uBottom = cellTop + U_H;
        const uCenter = cellTop + U_H / 2;
        const holeSpacing = U_H / 4;
        const hole1Y = uTop + holeSpacing - HOLE_SIZE / 2;
        const hole2Y = uCenter - HOLE_SIZE / 2;
        const hole3Y = uBottom - holeSpacing - HOLE_SIZE / 2;

        return (
          <g key={i}>
            <line
              x1="0" y1={uTop} x2={RAIL_W} y2={uTop}
              stroke="rgba(255,255,255,0.2)"
              strokeWidth="0.5"
            />
            <rect x={holeX} y={hole1Y} width={HOLE_SIZE} height={HOLE_SIZE} rx="0.5" fill="var(--rack-hole-fill)" />
            <rect x={holeX} y={hole2Y} width={HOLE_SIZE} height={HOLE_SIZE} rx="0.5" fill="var(--rack-hole-fill)" />
            <rect x={holeX} y={hole3Y} width={HOLE_SIZE} height={HOLE_SIZE} rx="0.5" fill="var(--rack-hole-fill)" />
            <text
              x={side === 'left' ? 9 : RAIL_W - 9}
              y={uCenter + 3}
              fill="rgba(255,255,255,0.45)"
              fontSize="8"
              fontFamily="system-ui"
              fontWeight="600"
              textAnchor="middle"
            >
              {startU + i}
            </text>
            <line
              x1="0" y1={uBottom} x2={RAIL_W} y2={uBottom}
              stroke="rgba(255,255,255,0.2)"
              strokeWidth="0.5"
            />
          </g>
        );
      })}
    </svg>
  );
}

export function RackRail({ totalU, side }: Props) {
  const viewH = totalU * CELL_H;

  const holeX = side === 'left' ? RAIL_W - HOLE_SIZE - 4 : 4;

  return (
    <svg
      className="block w-full h-full"
      viewBox={`0 0 ${RAIL_W} ${viewH}`}
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <rect x="0" y="0" width={RAIL_W} height={viewH} fill="var(--rack-rail-bg)" />
      {Array.from({ length: totalU }, (_, i) => {
        // Each cell: U_H of content, then U_GAP of spacing
        const cellTop = i * CELL_H;
        const uTop = cellTop;
        const uBottom = cellTop + U_H;
        const uCenter = cellTop + U_H / 2;

        {/* 3 holes evenly spaced vertically within the content area */}
        const holeSpacing = U_H / 4;
        const hole1Y = uTop + holeSpacing - HOLE_SIZE / 2;
        const hole2Y = uCenter - HOLE_SIZE / 2;
        const hole3Y = uBottom - holeSpacing - HOLE_SIZE / 2;

        return (
          <g key={i}>
            {/* Separator line at top of each U */}
            <line
              x1="0" y1={uTop} x2={RAIL_W} y2={uTop}
              stroke="rgba(255,255,255,0.2)"
              strokeWidth="0.5"
            />

            {/* 3 square holes */}
            <rect x={holeX} y={hole1Y} width={HOLE_SIZE} height={HOLE_SIZE} rx="0.5" fill="var(--rack-hole-fill)" />
            <rect x={holeX} y={hole2Y} width={HOLE_SIZE} height={HOLE_SIZE} rx="0.5" fill="var(--rack-hole-fill)" />
            <rect x={holeX} y={hole3Y} width={HOLE_SIZE} height={HOLE_SIZE} rx="0.5" fill="var(--rack-hole-fill)" />

            {/* U number centered in the content area */}
            <text
              x={side === 'left' ? 9 : RAIL_W - 9}
              y={uCenter + 3}
              fill="rgba(255,255,255,0.45)"
              fontSize="8"
              fontFamily="system-ui"
              fontWeight="600"
              textAnchor="middle"
            >
              {i + 1}
            </text>

            {/* Separator line at bottom of content (top of gap) */}
            <line
              x1="0" y1={uBottom} x2={RAIL_W} y2={uBottom}
              stroke="rgba(255,255,255,0.2)"
              strokeWidth="0.5"
            />
          </g>
        );
      })}
    </svg>
  );
}
