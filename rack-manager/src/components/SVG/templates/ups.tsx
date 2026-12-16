import { DARK_CHASSIS, DARK_EDGE, DARK_OVERLAY } from './shared';

interface Props {
  width: number;
  height: number;
  name: string;
}

export function UpsSVG({ width, height, name }: Props) {
  const batteryBars = 5;
  const activeBars = 4;

  return (
    <svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" role="img" aria-label={name}>
      <title>{name}</title>
      <rect x="0" y="0" width={width} height={height} fill={DARK_CHASSIS} />

      {/* APC logo area */}
      <rect x="10" y={height / 2 - 16} width="60" height="32" rx="2" fill={DARK_OVERLAY} stroke={DARK_EDGE} strokeWidth="0.7" />
      <text x="40" y={height / 2 - 2} fill="#c44" fontSize="11" fontFamily="system-ui" fontWeight="700" textAnchor="middle">
        APC
      </text>
      <text x="40" y={height / 2 + 10} fill="#65686f" fontSize="6" fontFamily="system-ui" textAnchor="middle">
        {name}
      </text>

      {/* Battery indicators */}
      <g transform={`translate(90, ${height / 2 - 10})`}>
        {Array.from({ length: batteryBars }, (_, i) => (
          <rect
            key={i}
            x={i * 12}
            y="0"
            width="8"
            height="20"
            rx="1"
            fill={i < activeBars ? '#4a4' : DARK_CHASSIS}
            stroke={i < activeBars ? '#6b6' : DARK_EDGE}
            strokeWidth="0.7"
          />
        ))}
      </g>

      {/* LCD display */}
      <rect x="170" y={height / 2 - 14} width="80" height="28" rx="2" fill="#0a1a0a" stroke={DARK_EDGE} strokeWidth="0.7" />
      <text x="210" y={height / 2 + 4} fill="#4a4" fontSize="8" fontFamily="monospace" textAnchor="middle">
        230V 50Hz
      </text>
    </svg>
  );
}
