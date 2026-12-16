import { UnifiDisplay, UNIFI_CHASSIS, UNIFI_DISPLAY_SIZE, UNIFI_DISPLAY_X, PORT_W, PORT_H, SFP_W, SFP_H, RJ45Port, SFPPort } from './shared';

interface Props {
  width: number;
  height: number;
  name: string;
}

export function UbiquitiUdmSVG({ width, height, name }: Props) {
  const midY = height / 2;

  // Display
  const displaySize = UNIFI_DISPLAY_SIZE;
  const displayX = UNIFI_DISPLAY_X;
  const displayY = midY - displaySize / 2;

  // HDD bay door (center)
  const bayX = 90;
  const bayW = 140;
  const bayH = height - 14;
  const bayY = 7;

  // RJ45 ports - 8 in 2x4 grid (canonical size)
  const portW = PORT_W;
  const portH = PORT_H;
  const portGapX = 0;
  const portGapY = 3; // room for the link LEDs under the top row
  const portsStartX = bayX + bayW + 20;
  const portsStartY = midY - portH - portGapY / 2;

  // SFP+ ports
  const sfpStartX = portsStartX + 4 * (portW + portGapX) + 8;

  return (
    <svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" role="img" aria-label={name}>
      <title>{name}</title>

      {/* Silver chassis */}
      <rect x="0" y="0" width={width} height={height} rx="1" fill={UNIFI_CHASSIS} />
      <line x1="0" y1="1" x2={width} y2="1" stroke="#abaeb4" strokeWidth="0.5" />
      <line x1="0" y1={height - 1} x2={width} y2={height - 1} stroke="#abaeb4" strokeWidth="0.5" />

      {/* Square LED display */}
      <UnifiDisplay x={displayX} y={displayY} size={displaySize} />


      {/* Horizontal divider line */}
      <line x1={displayX + displaySize + 12} y1={midY - 1} x2={bayX - 4} y2={midY - 1} stroke="#abaeb4" strokeWidth="0.5" />

      {/* HDD bay door */}
      <rect x={bayX} y={bayY} width={bayW} height={bayH} rx="2" fill="#cbcdd1" stroke="#abaeb4" strokeWidth="0.5" />
      <circle cx={bayX + bayW / 2} cy={midY} r="1" fill="#abaeb4" />
      <line x1={bayX + 4} y1={bayY + bayH - 3} x2={bayX + bayW - 4} y2={bayY + bayH - 3} stroke="#abaeb4" strokeWidth="0.5" />

      {/* RJ45 ports - 2 rows of 4 */}
      {Array.from({ length: 8 }, (_, i) => {
        const col = i % 4;
        const row = Math.floor(i / 4);
        const x = portsStartX + col * (portW + portGapX);
        const y = portsStartY + row * (portH + portGapY);
        return (
          <g key={i}>
            <RJ45Port x={x} y={y} variant="light" notch={row === 0 ? 'up' : 'down'} />
            <circle cx={x + portW / 2} cy={y + portH + 2} r="0.8" fill="#5a5" />
          </g>
        );
      })}

      {/* SFP+ ports */}
      {[0, 1].map((i) => <SFPPort key={`sfp${i}`} x={sfpStartX + i * (SFP_W + 4)} y={midY - SFP_H / 2} variant="light" />)}

      {/* Reset button */}
      <circle cx={width - 16} cy={midY} r="2" fill="#cbcdd1" stroke="#9a9da4" strokeWidth="0.5" />
    </svg>
  );
}
