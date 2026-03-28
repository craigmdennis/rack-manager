interface Props {
  width: number;
  height: number;
  name: string;
  productName: string;
}

export function UbiquitiSVG({ width, height, name, productName }: Props) {
  const portCount = productName.toLowerCase().includes('poe') || productName.toLowerCase().includes('switch') ? 24 : 8;
  const isDenseSwitch = portCount > 12;

  return (
    <svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="xMidYMid meet">
      <rect x="0" y="0" width={width} height={height} rx="2" fill="#2a3a5a" stroke="#4a6a9a" strokeWidth="1" />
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
        <g transform={`translate(${width / 2}, ${height / 2 - 6})`}>
          {Array.from({ length: portCount }, (_, i) => {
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
      ) : (
        <g transform={`translate(${width - portCount * 14 - 10}, ${(height - 14) / 2})`}>
          {Array.from({ length: portCount }, (_, i) => (
            <rect
              key={i}
              x={i * 14}
              y="0"
              width="10"
              height="14"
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
