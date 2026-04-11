import { RAIL_W, CELL_H, U_H, contentHeight } from './rack-constants';

const HOLE_SIZE = 4;

interface RailCellProps {
  uSize: number;
  startU: number;
  side: 'left' | 'right';
  style?: React.CSSProperties;
}

export function RailCell({ uSize, startU, side, style }: RailCellProps) {
  const isLeft = side === 'left';
  const textCenterPct = isLeft
    ? `${(9 / RAIL_W) * 100}%`
    : `${((RAIL_W - 9) / RAIL_W) * 100}%`;
  const holeCenterPct = isLeft
    ? `${(22 / RAIL_W) * 100}%`
    : `${(6 / RAIL_W) * 100}%`;

  return (
    <div
      className="bg-rack-rail-bg shadow-[inset_0_1px_0_0_rgba(255,255,255,0.2)]"
      aria-hidden="true"
      style={style}
    >
      <div
        className="relative"
        style={{ aspectRatio: `${RAIL_W} / ${contentHeight(uSize)}` }}
      >
        {Array.from({ length: uSize }, (_, i) => {
          const ch = contentHeight(uSize);
          const topPct = ((i * CELL_H) / ch) * 100;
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
                className="absolute text-[8px] leading-none font-semibold select-none pointer-events-none"
                style={{
                  color: 'rgba(255,255,255,0.45)',
                  top: `${topPct + heightPct / 2}%`,
                  left: textCenterPct,
                  transform: 'translate(-50%, -50%)',
                }}
              >
                {startU + i}
              </span>
              {[topPct + heightPct * 0.25, topPct + heightPct * 0.5, topPct + heightPct * 0.75].map((holePct) => (
                <div
                  key={holePct}
                  className="absolute bg-rack-hole-fill rounded-[0.5px] pointer-events-none"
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
