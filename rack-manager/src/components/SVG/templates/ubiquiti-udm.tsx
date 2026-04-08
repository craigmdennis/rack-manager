import { UnifiDisplay } from './shared';

interface Props {
  width: number;
  height: number;
  name: string;
}

export function UbiquitiUdmSVG({ width, height, name }: Props) {
  const midY = height / 2;

  // Display
  const displaySize = Math.min(height - 10, 34);
  const displayX = 10;
  const displayY = midY - displaySize / 2;

  // HDD bay door (center)
  const bayX = 90;
  const bayW = 140;
  const bayH = height - 14;
  const bayY = 7;

  // RJ45 ports - 8 in 2x4 grid
  const portW = 10;
  const portH = 7;
  const portGapX = 3;
  const portGapY = 2;
  const portsStartX = bayX + bayW + 20;
  const portsStartY = midY - portH - portGapY / 2;

  // SFP+ ports
  const sfpStartX = portsStartX + 4 * (portW + portGapX) + 8;
  const sfpW = 12;
  const sfpH = portH * 2 + portGapY;

  return (
    <svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="xMidYMid meet" role="img" aria-label={name}>
      <title>{name}</title>

      {/* Silver chassis */}
      <rect x="0" y="0" width={width} height={height} rx="1" fill="#d4d4d4" />
      <line x1="0" y1="1" x2={width} y2="1" stroke="#b0b0b0" strokeWidth="0.5" />
      <line x1="0" y1={height - 1} x2={width} y2={height - 1} stroke="#aaa" strokeWidth="0.5" />

      {/* Square LED display */}
      <UnifiDisplay x={displayX} y={displayY} size={displaySize} />

      {/* "UDM Pro" label */}
      <text x={displayX + displaySize / 2} y={displayY + displaySize + 9} fill="#888" fontSize="4.5" fontFamily="system-ui" fontWeight="500" textAnchor="middle">
        UDM Pro
      </text>

      {/* Horizontal divider line */}
      <line x1={displayX + displaySize + 12} y1={midY - 1} x2={bayX - 4} y2={midY - 1} stroke="#b0b0b0" strokeWidth="0.5" />

      {/* HDD bay door */}
      <rect x={bayX} y={bayY} width={bayW} height={bayH} rx="2" fill="#ccc" stroke="#aaa" strokeWidth="0.5" />
      <circle cx={bayX + bayW / 2} cy={midY} r="1" fill="#aaa" />
      <line x1={bayX + 4} y1={bayY + bayH - 3} x2={bayX + bayW - 4} y2={bayY + bayH - 3} stroke="#aaa" strokeWidth="0.5" />

      {/* RJ45 ports - 2 rows of 4 */}
      {Array.from({ length: 8 }, (_, i) => {
        const col = i % 4;
        const row = Math.floor(i / 4);
        const x = portsStartX + col * (portW + portGapX);
        const y = portsStartY + row * (portH + portGapY);
        return (
          <g key={i}>
            <rect x={x} y={y} width={portW} height={portH} rx="1" fill="#222" stroke="#333" strokeWidth="0.5" />
            <circle cx={x + portW / 2} cy={y + portH + 2} r="0.8" fill="#5a5" />
          </g>
        );
      })}

      {/* SFP+ ports */}
      {[0, 1].map((i) => (
        <rect
          key={`sfp${i}`}
          x={sfpStartX + i * (sfpW + 4)}
          y={midY - sfpH / 2}
          width={sfpW}
          height={sfpH}
          rx="1"
          fill="#222"
          stroke="#333"
          strokeWidth="0.5"
        />
      ))}

      {/* Reset button */}
      <circle cx={width - 16} cy={midY} r="2" fill="#ccc" stroke="#999" strokeWidth="0.5" />
      <text x={width - 16} y={midY + 8} fill="#999" fontSize="3.5" fontFamily="system-ui" textAnchor="middle">
        RESET
      </text>
    </svg>
  );
}
