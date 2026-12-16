import { UnifiDisplay, UNIFI_CHASSIS, UNIFI_DISPLAY_SIZE, UNIFI_DISPLAY_X, PORT_W, PORT_H, SFP_W, SFP_H, RJ45Port, SFPPort } from './shared';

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
  const displaySize = UNIFI_DISPLAY_SIZE;
  const displayX = UNIFI_DISPLAY_X;
  const displayY = midY - displaySize / 2;

  // Port dimensions (canonical)
  const portW = PORT_W;
  const portH = PORT_H;
  const portGapX = 0;
  const portGapY = 3; // room for the link LEDs under the top row

  // Port block positioning
  const portsPerRow = isDenseSwitch ? 12 : portCount;
  const portRows = isDenseSwitch ? 2 : 1;
  const portBlockW = portsPerRow * (portW + portGapX) - portGapX;
  const portBlockStartX = isDenseSwitch
    ? width / 2 - portBlockW / 2 + 20
    : width - portBlockW - 80;
  const portBlockStartY = midY - (portRows * (portH + portGapY) - portGapY) / 2;

  // SFP+ ports (right of RJ45 block)
  const sfpX = portBlockStartX + portBlockW + 10;


  return (
    <svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" role="img" aria-label={name}>
      <title>{name}</title>

      {/* Silver chassis */}
      <rect x="0" y="0" width={width} height={height} rx="1" fill={UNIFI_CHASSIS} />
      <line x1="0" y1="1" x2={width} y2="1" stroke="#abaeb4" strokeWidth="0.5" />
      <line x1="0" y1={height - 1} x2={width} y2={height - 1} stroke="#abaeb4" strokeWidth="0.5" />

      {/* Horizontal vent slits (top area) */}
      {[0.22, 0.30].map((pct, i) => (
        <line
          key={i}
          x1={displayX + displaySize + 16}
          y1={height * pct}
          x2={portBlockStartX - 10}
          y2={height * pct}
          stroke="#b8bbc0"
          strokeWidth="0.7"
        />
      ))}

      {/* Square LED display */}
      <UnifiDisplay x={displayX} y={displayY} size={displaySize} />


      {/* RJ45 ports */}
      {Array.from({ length: portCount }, (_, i) => {
        const col = i % portsPerRow;
        const row = Math.floor(i / portsPerRow);
        const x = portBlockStartX + col * (portW + portGapX);
        const y = portBlockStartY + row * (portH + portGapY);
        const isEven = i % 2 === 0;
        return (
          <g key={i}>
            <RJ45Port x={x} y={y} variant="light" notch={row === 0 ? 'up' : 'down'} />
            {/* Alternating green/amber LEDs */}
            <circle cx={x + 3} cy={y + portH + 2} r="0.7" fill={isEven ? "#e8a020" : "#5a5"} />
            <circle cx={x + portW - 3} cy={y + portH + 2} r="0.7" fill="#5a5" />
          </g>
        );
      })}

      {/* SFP+ ports */}
      {[0, 1].map((i) => <SFPPort key={`sfp${i}`} x={sfpX + i * (SFP_W + 3)} y={midY - SFP_H / 2} variant="light" />)}

      {/* Reset button */}
      <circle cx={width - 14} cy={midY} r="2" fill="#cbcdd1" stroke="#9a9da4" strokeWidth="0.5" />
    </svg>
  );
}
