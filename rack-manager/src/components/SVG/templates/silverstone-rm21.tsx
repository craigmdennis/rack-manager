import { useId } from 'react';
import { DARK_CHASSIS, DARK_EDGE, DARK_OVERLAY } from './shared';

interface Props {
  width: number;
  height: number;
  name: string;
}

export function SilverstoneRM21SVG({ width, height, name }: Props) {
  const ventPatternId = `vent-lines${useId()}`;
  // Drive bay grid: 8 bays in a row (4 + gap + 4), bottom half
  const bayCount = 8;
  const bayW = 40;
  const bayH = Math.min(42, height * 0.50);
  const bayGapX = 3;
  const bayGroupGap = 10;
  const totalBaysW = bayCount * bayW + (bayCount - 1) * bayGapX + bayGroupGap;
  const bayStartX = (width - totalBaysW) / 2;
  const bayY = height - bayH - 5;
  const latchW = 6;

  // Control panel: upper-left
  const panelX = 10;
  const panelY = 6;
  const panelW = 80;
  const panelH = height - bayH - 16;

  // Mesh vent: upper-center/right
  const ventX = panelX + panelW + 10;
  const ventW = width - ventX - 14;
  const ventH = panelH;
  const ventY = panelY;

  return (
    <svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" role="img" aria-label={name}>
      <title>{name}</title>

      {/* Main chassis */}
      <rect x="0" y="0" width={width} height={height} fill={DARK_CHASSIS} />

      {/* Control panel area */}
      <rect x={panelX} y={panelY} width={panelW} height={panelH} rx="2" fill={DARK_OVERLAY} stroke={DARK_EDGE} strokeWidth="0.7" />
      {/* Blue power LED */}
      <circle cx={panelX + 10} cy={panelY + panelH / 2} r="2.5" fill="#4488ff" />
      {/* USB 3.0 port (blue) */}
      <rect x={panelX + 20} y={panelY + panelH / 2 - 3} width="11" height="6" rx="1" fill={DARK_OVERLAY} stroke="#2266cc" strokeWidth="1" />
      {/* USB 2.0 port */}
      <rect x={panelX + 36} y={panelY + panelH / 2 - 3} width="11" height="6" rx="1" fill={DARK_OVERLAY} stroke={DARK_EDGE} strokeWidth="0.7" />
      {/* Power/reset buttons */}
      <circle cx={panelX + 58} cy={panelY + panelH / 2} r="3.5" fill={DARK_CHASSIS} stroke={DARK_EDGE} strokeWidth="0.7" />
      <circle cx={panelX + 70} cy={panelY + panelH / 2} r="2.5" fill={DARK_CHASSIS} stroke={DARK_EDGE} strokeWidth="0.7" />

      {/* Mesh ventilation grille */}
      <defs>
        <pattern id={ventPatternId} width="3" height="3" patternUnits="userSpaceOnUse">
          <line x1="1.5" y1="0" x2="1.5" y2="3" stroke={DARK_CHASSIS} strokeWidth="0.7" />
        </pattern>
      </defs>
      <rect x={ventX} y={ventY} width={ventW} height={ventH} rx="2" fill={DARK_OVERLAY} />
      <rect x={ventX + 2} y={ventY + 2} width={ventW - 4} height={ventH - 4} fill={`url(#${ventPatternId})`} />

      {/* Drive bays */}
      {Array.from({ length: bayCount }, (_, i) => {
        const groupOffset = i >= 4 ? bayGroupGap : 0;
        const x = bayStartX + i * (bayW + bayGapX) + groupOffset;
        return (
          <g key={i}>
            {/* Bay housing */}
            <rect x={x} y={bayY} width={bayW} height={bayH} rx="1.5" fill={DARK_CHASSIS} stroke={DARK_EDGE} strokeWidth="0.7" />
            {/* Drive ventilation pattern */}
            {Array.from({ length: 5 }, (_, j) => (
              <line
                key={j}
                x1={x + 4}
                y1={bayY + 6 + j * (bayH - 12) / 4}
                x2={x + bayW - latchW - 4}
                y2={bayY + 6 + j * (bayH - 12) / 4}
                stroke={DARK_OVERLAY}
                strokeWidth="1"
              />
            ))}
            {/* Red latch handle */}
            <rect
              x={x + bayW - latchW - 1.5}
              y={bayY + 3}
              width={latchW}
              height={bayH - 6}
              rx="1"
              fill="#cc3333"
            />
            {/* Latch notch */}
            <rect
              x={x + bayW - latchW}
              y={bayY + bayH / 2 - 3}
              width={3.5}
              height={6}
              rx="0.5"
              fill="#aa2222"
            />
          </g>
        );
      })}

      {/* Branding - subtle */}
      <text x={ventX + ventW / 2} y={ventY + ventH + 8} fill="#54575d" fontSize="5" fontFamily="system-ui" textAnchor="middle">
        SILVERSTONE
      </text>
    </svg>
  );
}
