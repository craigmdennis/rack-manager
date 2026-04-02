import { RAIL_W, RACK_SPACING_PX } from './rack-constants';

const HOLE_SIZE = 4;

interface Props {
  uSize: number;
  startU: number;
  side: 'left' | 'right';
}

export function RailCell({ uSize, startU, side }: Props) {
  const isLeft = side === 'left';
  // X centers as % of RAIL_W (28), mirroring original SVG coordinate math.
  // Text: left rail x=9, right rail x=19 (both textAnchor="middle" in SVG).
  // Holes: left rail rect x=20 → center x=22, right rail rect x=4 → center x=6.
  const textCenterPct = isLeft
    ? `${(9 / RAIL_W) * 100}%`
    : `${((RAIL_W - 9) / RAIL_W) * 100}%`;
  const holeCenterPct = isLeft
    ? `${(22 / RAIL_W) * 100}%`
    : `${(6 / RAIL_W) * 100}%`;

  return (
    <div
      className="flex flex-col bg-rack-rail-bg border-t border-white/20"
      style={{ paddingTop: RACK_SPACING_PX / 2, paddingBottom: RACK_SPACING_PX / 2 }}
      aria-hidden="true"
    >
      {Array.from({ length: uSize }, (_, i) => (
        <div
          key={i}
          className={`flex-1 relative${i > 0 ? ' border-t border-white/20' : ''}`}
        >
          {/* U number */}
          <span
            className="absolute text-[8px] leading-none font-semibold select-none pointer-events-none"
            style={{
              color: 'rgba(255,255,255,0.45)',
              top: '50%',
              left: textCenterPct,
              transform: 'translate(-50%, -50%)',
            }}
          >
            {startU + i}
          </span>
          {/* 3 square holes at 25%, 50%, 75% of U height */}
          {[25, 50, 75].map((topPct) => (
            <div
              key={topPct}
              className="absolute bg-rack-hole-fill rounded-[0.5px] pointer-events-none"
              style={{
                width: HOLE_SIZE,
                height: HOLE_SIZE,
                top: `${topPct}%`,
                left: holeCenterPct,
                transform: 'translate(-50%, -50%)',
              }}
            />
          ))}
        </div>
      ))}
    </div>
  );
}
