import { U_H, contentHeight } from './rack-constants';

// Sizes are fractions of the rail's width (cqw), so holes and numbers scale with the rack.
const HOLE_SIZE = '18cqw';
const LABEL_SIZE = '35cqw';

interface RailCellProps {
  uSize: number;
  /** Number printed on the cell's first U; numbers count down the rack. */
  firstLabel: number;
  side: 'left' | 'right';
  style?: React.CSSProperties;
}

export function RailCell({ uSize, firstLabel, side, style }: RailCellProps) {
  const isLeft = side === 'left';
  const textCenterPct = isLeft
    ? '32%'
    : '68%';
  const holeCenterPct = isLeft
    ? '79%'
    : '21%';

  return (
    <div
      // A dark line on the side toward the interior marks the rail's inner edge.
      className={`bg-rack-rail-bg ${isLeft ? 'shadow-[inset_0_1px_0_0_rgba(255,255,255,0.2),inset_-1px_0_0_0_rgba(0,0,0,0.7)]' : 'shadow-[inset_0_1px_0_0_rgba(255,255,255,0.2),inset_1px_0_0_0_rgba(0,0,0,0.7)]'}`}
      aria-hidden="true"
      style={style}
    >
      <div
        className="relative h-full"
        style={{ containerType: 'inline-size' }}
      >
        {Array.from({ length: uSize }, (_, i) => {
          const ch = contentHeight(uSize);
          const topPct = ((i * U_H) / ch) * 100;
          const heightPct = (U_H / ch) * 100;
          return (
            <div key={i}>
              {i > 0 && (
                <div
                  className="absolute inset-x-0 border-t border-white/20"
                  style={{ top: `${topPct}%` }}
                />
              )}
              <span
                className="absolute leading-none font-semibold select-none pointer-events-none"
                style={{
                  fontSize: LABEL_SIZE,
                  color: 'rgba(255,255,255,0.45)',
                  top: `${topPct + heightPct / 2}%`,
                  left: textCenterPct,
                  transform: 'translate(-50%, -50%)',
                }}
              >
                {firstLabel - i}
              </span>
              {[1 / 7, 1 / 2, 6 / 7].map((f) => topPct + heightPct * f).map((holePct) => (
                <div
                  key={holePct}
                  className="absolute bg-rack-hole-fill rounded-[12%] pointer-events-none"
                  style={{
                    width: HOLE_SIZE,
                    height: HOLE_SIZE,
                    top: `${holePct}%`,
                    left: holeCenterPct,
                    transform: 'translate(-50%, -50%)',
                  }}
                />
              ))}
            </div>
          );
        })}
      </div>
    </div>
  );
}
