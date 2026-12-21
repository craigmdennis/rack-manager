// Sizes are fractions of the rail's width (cqw), so holes and numbers scale with the rack.
const HOLE_SIZE = '18cqw';
const LABEL_SIZE = '35cqw';
// EIA-310 hole positions within one U, as fractions of its height.
const HOLES = [1 / 7, 1 / 2, 6 / 7].map((f) => `${f * 100}%`);

interface RailCellProps {
  /** The U number printed on the cell. */
  label: number;
  side: 'left' | 'right';
  style?: React.CSSProperties;
}

/** One U of a rack rail: its number and its three mounting holes. */
export function RailCell({ label, side, style }: RailCellProps) {
  const isLeft = side === 'left';

  return (
    <div
      // A dark line on the side toward the interior marks the rail's inner edge.
      className={`bg-rack-rail-bg ${isLeft ? 'shadow-[inset_0_1px_0_0_rgba(255,255,255,0.2),inset_-1px_0_0_0_rgba(0,0,0,0.7)]' : 'shadow-[inset_0_1px_0_0_rgba(255,255,255,0.2),inset_1px_0_0_0_rgba(0,0,0,0.7)]'}`}
      aria-hidden="true"
      style={style}
    >
      <div className="relative h-full" style={{ containerType: 'inline-size' }}>
        <span
          className="absolute leading-none font-semibold select-none pointer-events-none"
          style={{ fontSize: LABEL_SIZE, color: 'rgba(255,255,255,0.45)', top: '50%', left: isLeft ? '32%' : '68%', transform: 'translate(-50%, -50%)' }}
        >
          {label}
        </span>
        {HOLES.map((top) => (
          <div
            key={top}
            className="absolute bg-rack-hole-fill rounded-[12%] pointer-events-none"
            style={{ width: HOLE_SIZE, height: HOLE_SIZE, top, left: isLeft ? '79%' : '21%', transform: 'translate(-50%, -50%)' }}
          />
        ))}
      </div>
    </div>
  );
}
