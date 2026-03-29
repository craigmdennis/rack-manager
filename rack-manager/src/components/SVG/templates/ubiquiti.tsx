interface Props {
  width: number;
  height: number;
  name: string;
  productName: string;
}

// Standardized RJ45 port dimensions
const PORT_W = 8;
const PORT_H = 6;
const PORT_GAP_X = 2;
const PORT_GAP_Y = 2;
const LARGE_PORT_W = 10;
const LARGE_PORT_H = 12;
const LARGE_PORT_GAP = 4;

export function UbiquitiSVG({ width, height, name, productName }: Props) {
  const portCount = productName.toLowerCase().includes('poe') || productName.toLowerCase().includes('switch') ? 24 : 8;
  const isDenseSwitch = portCount > 12;

  return (
    <svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="xMidYMid meet" role="img" aria-label={name}>
      <title>{name}</title>
      <rect x="0" y="0" width={width} height={height} fill="#2a3a5a" />
      {/* Status LED */}
      <circle cx="16" cy={height / 2} r="3" fill="#4af" />
      {/* Brand */}
      <text x="36" y={height / 2 + 3} fill="#8ab" fontSize="8" fontFamily="system-ui" fontWeight="600">
        UBIQUITI
      </text>
      <text x="110" y={height / 2 + 3} fill="#6a8aaa" fontSize="7" fontFamily="system-ui">
        {name}
      </text>
      {/* Ports */}
      {isDenseSwitch ? (
        <g transform={`translate(${width / 2}, ${(height - (2 * (PORT_H + PORT_GAP_Y) - PORT_GAP_Y)) / 2})`}>
          {Array.from({ length: portCount }, (_, i) => {
            const row = Math.floor(i / 12);
            const col = i % 12;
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
      ) : (
        <g transform={`translate(${width - portCount * (LARGE_PORT_W + LARGE_PORT_GAP) - 10}, ${(height - LARGE_PORT_H) / 2})`}>
          {Array.from({ length: portCount }, (_, i) => (
            <rect
              key={i}
              x={i * (LARGE_PORT_W + LARGE_PORT_GAP)}
              y="0"
              width={LARGE_PORT_W}
              height={LARGE_PORT_H}
              rx="1"
              fill="#1a2a3a"
              stroke="#4a6a9a"
              strokeWidth="0.5"
            />
          ))}
        </g>
      )}
    </svg>
  );
}
