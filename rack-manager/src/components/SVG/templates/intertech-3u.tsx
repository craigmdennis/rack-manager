import { useId } from 'react';
import { DARK_CHASSIS, DARK_EDGE, DARK_OVERLAY } from './shared';

interface Props {
  width: number;
  height: number;
  name: string;
}

export function InterTech3USVG({ width, height, name }: Props) {
  const midY = height / 2;

  // Three front panel sections with dividers
  const sectionGap = 3;
  const inset = 6;
  const sectionY = inset;
  const sectionH = height - inset * 2;

  // Section widths (left: ODD bay, center: controls, right: vent)
  const leftW = width * 0.30;
  const centerW = width * 0.30;
  const rightW = width - leftW - centerW - inset * 2 - sectionGap * 2;

  const leftX = inset;
  const centerX = leftX + leftW + sectionGap;
  const rightX = centerX + centerW + sectionGap;

  // Vent hole grid pattern
  const ventPatternId = `vent-grid${useId()}`;
  const holeSize = 3;
  const holeGap = 2;
  const holePitch = holeSize + holeGap;

  return (
    <svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" role="img" aria-label={name}>
      <title>{name}</title>

      {/* Main chassis */}
      <rect x="0" y="0" width={width} height={height} fill={DARK_CHASSIS} />

      {/* Left section: 5.25" ODD bay cover */}
      <rect x={leftX} y={sectionY} width={leftW} height={sectionH} rx="2" fill={DARK_CHASSIS} stroke={DARK_EDGE} strokeWidth="0.7" />
      {/* Bay cover horizontal lines */}
      <line x1={leftX + 8} y1={sectionY + sectionH * 0.35} x2={leftX + leftW - 8} y2={sectionY + sectionH * 0.35} stroke={DARK_OVERLAY} strokeWidth="0.7" />
      <line x1={leftX + 8} y1={sectionY + sectionH * 0.65} x2={leftX + leftW - 8} y2={sectionY + sectionH * 0.65} stroke={DARK_OVERLAY} strokeWidth="0.7" />
      {/* Eject button */}
      <rect x={leftX + leftW - 16} y={midY - 3} width="8" height="6" rx="1" fill={DARK_CHASSIS} stroke={DARK_EDGE} strokeWidth="0.5" />

      {/* Center section: controls */}
      <rect x={centerX} y={sectionY} width={centerW} height={sectionH} rx="2" fill={DARK_CHASSIS} stroke={DARK_EDGE} strokeWidth="0.7" />

      {/* Power/HDD LEDs */}
      <circle cx={centerX + 20} cy={midY - 10} r="2" fill={DARK_CHASSIS} stroke={DARK_EDGE} strokeWidth="0.5" />
      <circle cx={centerX + 30} cy={midY - 10} r="2" fill={DARK_CHASSIS} stroke={DARK_EDGE} strokeWidth="0.5" />

      {/* USB 3.0 port */}
      <rect x={centerX + 16} y={midY + 2} width="12" height="7" rx="1" fill={DARK_OVERLAY} stroke="#2266cc" strokeWidth="0.8" />
      {/* USB 2.0 port */}
      <rect x={centerX + 34} y={midY + 2} width="12" height="7" rx="1" fill={DARK_OVERLAY} stroke={DARK_EDGE} strokeWidth="0.7" />

      {/* Key lock */}
      <circle cx={centerX + centerW - 24} cy={midY} r="6" fill={DARK_CHASSIS} stroke={DARK_EDGE} strokeWidth="0.7" />
      {/* Keyhole */}
      <line x1={centerX + centerW - 24} y1={midY - 3} x2={centerX + centerW - 24} y2={midY + 3} stroke="#65686f" strokeWidth="1.2" strokeLinecap="round" />
      <line x1={centerX + centerW - 26} y1={midY} x2={centerX + centerW - 22} y2={midY} stroke="#65686f" strokeWidth="1.2" strokeLinecap="round" />

      {/* Right section: ventilation mesh */}
      <rect x={rightX} y={sectionY} width={rightW} height={sectionH} rx="2" fill={DARK_CHASSIS} stroke={DARK_EDGE} strokeWidth="0.7" />

      {/* Vent hole grid via pattern */}
      <defs>
        <pattern id={ventPatternId} width={holePitch} height={holePitch} patternUnits="userSpaceOnUse">
          <rect x="0" y="0" width={holeSize} height={holeSize} rx="0.5" fill={DARK_OVERLAY} stroke={DARK_OVERLAY} strokeWidth="0.3" />
        </pattern>
      </defs>
      <rect x={rightX + 4} y={sectionY + 4} width={rightW - 8} height={sectionH - 8} fill={`url(#${ventPatternId})`} />

      {/* Branding */}
      <text x={centerX + centerW / 2} y={sectionY + sectionH - 6} fill="#54575d" fontSize="5" fontFamily="system-ui" textAnchor="middle">
        INTER-TECH
      </text>
    </svg>
  );
}
