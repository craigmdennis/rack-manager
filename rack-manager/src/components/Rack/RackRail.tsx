import './RackPanel.css';

interface Props {
  totalU: number;
  uHeight: number;
  side: 'left' | 'right';
}

const RAIL_W = 18;
const HOLE_W = 6;
const HOLE_H = 4;
const PAD = 4; // must match .rack-slots padding

export function RackRail({ totalU, uHeight, side }: Props) {
  const gap = 1;
  const slotsH = totalU * uHeight + (totalU - 1) * gap;
  const viewH = slotsH + PAD * 2;

  return (
    <svg
      className={`rack-rail rack-rail-${side}`}
      viewBox={`0 0 ${RAIL_W} ${viewH}`}
      preserveAspectRatio="none"
    >
      <rect x="0" y="0" width={RAIL_W} height={viewH} fill="var(--rack-rail-bg)" />

      {Array.from({ length: totalU }, (_, i) => {
        const yCenter = PAD + i * (uHeight + gap) + uHeight / 2;
        const holeX = (RAIL_W - HOLE_W) / 2;
        return (
          <rect
            key={i}
            x={holeX}
            y={yCenter - HOLE_H / 2}
            width={HOLE_W}
            height={HOLE_H}
            rx="1"
            fill="var(--rack-hole-fill)"
          />
        );
      })}
    </svg>
  );
}
