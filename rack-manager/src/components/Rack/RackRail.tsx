import type { RackSegment } from '../../lib/rack-preview';
import { RAIL_W, U_H, RACK_SPACING_PX } from './rack-constants';

const HOLE_SIZE = 4;

interface SegmentProps {
  uSize: number;
  startU: number;
  side: 'left' | 'right';
}

function RailSegment({ uSize, startU, side }: SegmentProps) {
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
      className="border-t border-white/20"
      style={{ paddingTop: RACK_SPACING_PX / 2, paddingBottom: RACK_SPACING_PX / 2 }}
    >
      {/* aspectRatio matches device SVG height: both use uSize * U_H / column_width */}
      <div
        className="relative"
        style={{ aspectRatio: `${RAIL_W} / ${uSize * U_H}` }}
      >
        {Array.from({ length: uSize }, (_, i) => {
          const topPct = (i / uSize) * 100;
          const heightPct = 100 / uSize;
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

interface RailProps {
  side: 'left' | 'right';
  segments: RackSegment[];
}

export function Rail({ side, segments }: RailProps) {
  return (
    <div className="flex flex-col bg-rack-rail-bg" aria-hidden="true">
      {segments.map((segment) => {
        if (segment.type === 'gap') {
          return Array.from({ length: segment.uCount }, (_, i) => (
            <RailSegment
              key={`empty-${segment.startU + i}`}
              uSize={1}
              startU={segment.startU + i}
              side={side}
            />
          ));
        }
        return (
          <RailSegment
            key={segment.device.id}
            uSize={segment.device.uSize}
            startU={segment.slot.startU}
            side={side}
          />
        );
      })}
    </div>
  );
}
