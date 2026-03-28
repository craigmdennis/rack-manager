interface Props {
  width: number;
  height: number;
  name: string;
}

export function NetworkSwitchSVG({ width, height, name }: Props) {
  return (
    <svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="xMidYMid meet">
      <rect x="0" y="0" width={width} height={height} rx="2" fill="#2a3a5a" stroke="#4a6a9a" strokeWidth="1" />
      <circle cx="16" cy={height / 2} r="3" fill="#4af" />
      <text x="36" y={height / 2 + 3} fill="#8ab" fontSize="8" fontFamily="system-ui" fontWeight="600">
        {name.toUpperCase()}
      </text>
      {/* Dense port grid */}
      <g transform={`translate(${width / 2}, ${height / 2 - 6})`}>
        {Array.from({ length: 24 }, (_, i) => {
          const row = Math.floor(i / 12);
          const col = i % 12;
          return (
            <rect
              key={i}
              x={col * 8}
              y={row * 7}
              width="6"
              height="5"
              fill="#1a2a3a"
              stroke="#4a6a9a"
              strokeWidth="0.3"
            />
          );
        })}
      </g>
    </svg>
  );
}
