interface Props {
  width: number;
  height: number;
  name: string;
}

export function FanUnitSVG({ width, height, name }: Props) {
  const fanRadius = Math.min(height / 2 - 4, 16);
  const fanCount = Math.min(5, Math.floor((width - 40) / (fanRadius * 2 + 20)));
  const spacing = width / (fanCount + 1);

  return (
    <svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="xMidYMid meet" role="img" aria-label={name}>
      <title>{name}</title>
      <rect x="0" y="0" width={width} height={height} fill="#e0e0e0" />
      {Array.from({ length: fanCount }, (_, i) => {
        const cx = spacing * (i + 1);
        const cy = height / 2;
        return (
          <g key={i}>
            <circle cx={cx} cy={cy} r={fanRadius} fill="none" stroke="#aaa" strokeWidth="1.2" />
            <circle cx={cx} cy={cy} r={fanRadius / 2} fill="none" stroke="#bbb" strokeWidth="0.7" />
          </g>
        );
      })}
      <text x={width - 10} y={height / 2 + 3} fill="#aaa" fontSize="6" fontFamily="system-ui" textAnchor="end">
        FAN
      </text>
    </svg>
  );
}
