import { UnifiDisplay } from './shared';

interface Props {
  width: number;
  height: number;
  name: string;
  productName: string;
}

export function UbiquitiSVG({ width, height, name, productName }: Props) {
  const midY = height / 2;
  const portCount = productName.toLowerCase().includes('poe') || productName.toLowerCase().includes('switch') ? 24 : 8;
  const isDenseSwitch = portCount > 12;

  // Display dimensions
  const displaySize = Math.min(height - 10, 34);
  const displayX = 10;
  const displayY = midY - displaySize / 2;

  // Port dimensions
  const portW = 10;
  const portH = 7;
  const portGapX = 2.5;
  const portGapY = 2;

  // Port block positioning
  const portsPerRow = isDenseSwitch ? 12 : portCount;
  const portRows = isDenseSwitch ? 2 : 1;
  const portBlockW = portsPerRow * (portW + portGapX) - portGapX;
  const portBlockStartX = isDenseSwitch
    ? width / 2 - portBlockW / 2 + 20
    : width - portBlockW - 40;
  const portBlockStartY = midY - (portRows * (portH + portGapY) - portGapY) / 2;

  // SFP+ ports (right of RJ45 block)
  const sfpX = portBlockStartX + portBlockW + 10;
  const sfpW = 13;
  const sfpH = portRows * (portH + portGapY) - portGapY;

  // Model label
  const labelParts = productName.replace(/ubiquiti\s*/i, '').trim();

  return (
    <svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="xMidYMid meet" role="img" aria-label={name}>
      <title>{name}</title>

      {/* Silver chassis */}
      <rect x="0" y="0" width={width} height={height} rx="1" fill="#d4d4d4" />
      <line x1="0" y1="1" x2={width} y2="1" stroke="#b0b0b0" strokeWidth="0.5" />
      <line x1="0" y1={height - 1} x2={width} y2={height - 1} stroke="#aaa" strokeWidth="0.5" />

      {/* Horizontal vent slits (top area) */}
      {[0.22, 0.30].map((pct, i) => (
        <line
          key={i}
          x1={displayX + displaySize + 16}
          y1={height * pct}
          x2={portBlockStartX - 10}
          y2={height * pct}
          stroke="#bbb"
          strokeWidth="0.7"
        />
      ))}

      {/* Square LED display */}
      <UnifiDisplay x={displayX} y={displayY} size={displaySize} />

      {/* Model label below display */}
      <text x={displayX + displaySize / 2} y={displayY + displaySize + 9} fill="#888" fontSize="4.5" fontFamily="system-ui" fontWeight="500" textAnchor="middle">
        {labelParts}
      </text>

      {/* RJ45 ports */}
      {Array.from({ length: portCount }, (_, i) => {
        const col = i % portsPerRow;
        const row = Math.floor(i / portsPerRow);
        const x = portBlockStartX + col * (portW + portGapX);
        const y = portBlockStartY + row * (portH + portGapY);
        const isEven = i % 2 === 0;
        return (
          <g key={i}>
            <rect x={x} y={y} width={portW} height={portH} rx="1" fill="#222" stroke="#444" strokeWidth="0.5" />
            {/* Alternating green/amber LEDs */}
            <circle cx={x + 3} cy={y + portH + 2} r="0.7" fill={isEven ? "#e8a020" : "#5a5"} />
            <circle cx={x + portW - 3} cy={y + portH + 2} r="0.7" fill="#5a5" />
          </g>
        );
      })}

      {/* SFP+ ports */}
      {[0, 1].map((i) => (
        <rect
          key={`sfp${i}`}
          x={sfpX + i * (sfpW + 3)}
          y={midY - sfpH / 2}
          width={sfpW}
          height={sfpH}
          rx="1"
          fill="#222"
          stroke="#444"
          strokeWidth="0.5"
        />
      ))}

      {/* Reset button */}
      <circle cx={width - 14} cy={midY} r="2" fill="#ccc" stroke="#999" strokeWidth="0.5" />
      <text x={width - 14} y={midY + 8} fill="#999" fontSize="3.5" fontFamily="system-ui" textAnchor="middle">
        RESET
      </text>
    </svg>
  );
}
