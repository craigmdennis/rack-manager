interface Props {
  width: number;
  height: number;
  name: string;
}

// Standardized RJ45 port dimensions
const PORT_W = 8;
const PORT_H = 6;
const PORT_GAP_X = 2;
const PORT_GAP_Y = 2;

export function NetworkSwitchSVG({ width, height, name }: Props) {
  const portsPerRow = 12;
  const rows = 2;
  const totalPortCount = portsPerRow * rows;
  const gridH = rows * (PORT_H + PORT_GAP_Y) - PORT_GAP_Y;
  const gridX = width / 2;
  const gridY = (height - gridH) / 2;

  return (
    <svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="xMidYMid meet" role="img" aria-label={name}>
      <title>{name}</title>
      <rect x="0" y="0" width={width} height={height} fill="#2a3a5a" />
      <circle cx="16" cy={height / 2} r="3" fill="#4af" />
      <text x="36" y={height / 2 + 3} fill="#8ab" fontSize="8" fontFamily="system-ui" fontWeight="600">
        {name.toUpperCase()}
      </text>
      {/* Dense port grid */}
      <g transform={`translate(${gridX}, ${gridY})`}>
        {Array.from({ length: totalPortCount }, (_, i) => {
          const row = Math.floor(i / portsPerRow);
          const col = i % portsPerRow;
          return (
            <rect
              key={i}
              x={col * (PORT_W + PORT_GAP_X)}
              y={row * (PORT_H + PORT_GAP_Y)}
              width={PORT_W}
              height={PORT_H}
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
