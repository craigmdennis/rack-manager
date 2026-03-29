import { RAIL_W, U_H, CELL_H } from './rack-constants';

interface Props {
  uSize: number;
  startU: number;
  side: 'left' | 'right';
}

const HOLE_SIZE = 4;

export function RackRailSegment({ uSize, startU, side }: Props) {
  const segmentH = uSize * CELL_H - 1; // -1 to avoid sub-pixel overlap with gap
  const holeX = side === 'left' ? RAIL_W - HOLE_SIZE - 4 : 4;

  return (
    <svg
      className="block w-full h-full"
      viewBox={`0 0 ${RAIL_W} ${segmentH}`}
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <rect x="0" y="0" width={RAIL_W} height={segmentH} fill="var(--rack-rail-bg)" />
      {Array.from({ length: uSize }, (_, i) => {
        const cellTop = i * CELL_H;
        const uBottom = cellTop + U_H;
        const uCenter = cellTop + U_H / 2;

        const holeSpacing = U_H / 4;
        const hole1Y = cellTop + holeSpacing - HOLE_SIZE / 2;
        const hole2Y = uCenter - HOLE_SIZE / 2;
        const hole3Y = uBottom - holeSpacing - HOLE_SIZE / 2;

        return (
          <g key={i}>
            {/* Separator line at top of each U */}
            <line
              x1="0" y1={cellTop} x2={RAIL_W} y2={cellTop}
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
              {startU + i}
            </text>

            {/* Separator line at bottom of content */}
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

/** Single 1U rail segment for empty slots */
export function RackRailEmpty({ uNumber, side }: { uNumber: number; side: 'left' | 'right' }) {
  return <RackRailSegment uSize={1} startU={uNumber} side={side} />;
}
