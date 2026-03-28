interface Props {
  totalU: number;
  uHeight: number;
  side: 'left' | 'right';
}

const RAIL_W = 18;
const HOLE_W = 6;
const HOLE_H = 4;
const PAD = 4;

export function RackRail({ totalU, uHeight, side }: Props) {
  const gap = 1;
  const slotsH = totalU * uHeight + (totalU - 1) * gap;
  const viewH = slotsH + PAD * 2;

  return (
    <svg
      className="shrink-0 w-4.5 block h-auto"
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
