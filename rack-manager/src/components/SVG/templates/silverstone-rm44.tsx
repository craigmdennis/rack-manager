import { useId } from 'react';
import { DARK_CHASSIS, DARK_EDGE, DARK_OVERLAY } from './shared';

interface Props {
  width: number;
  height: number;
  name: string;
}

export function SilverstoneRM44SVG({ width, height, name }: Props) {
  const frameInset = 4;
  const meshX = frameInset + 6;
  const meshY = frameInset + 6;
  const meshW = width - (meshX) * 2;
  const meshH = height - (meshY) * 2;

  // Triangle mesh pattern parameters
  const triSize = 8;
  const triH = triSize * 0.866; // equilateral triangle height

  // V-notch dimensions
  const notchW = 50;
  const notchH = 18;
  const notchX = width / 2 - notchW / 2;
  const notchY = frameInset;

  // Lock circle
  const lockCx = width / 2;
  const lockCy = notchY + notchH - 4;

  const patternId = `tri-mesh${useId()}`;

  return (
    <svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" role="img" aria-label={name}>
      <title>{name}</title>

      <defs>
        {/* Triangular mesh pattern */}
        <pattern id={patternId} x="0" y="0" width={triSize} height={triH * 2} patternUnits="userSpaceOnUse">
          {/* Row 1: upward triangle */}
          <path
            d={`M0,${triH} L${triSize / 2},0 L${triSize},${triH} Z`}
            fill="none"
            stroke={DARK_CHASSIS}
            strokeWidth="0.8"
          />
          {/* Row 2: downward triangle */}
          <path
            d={`M0,${triH} L${triSize / 2},${triH * 2} L${triSize},${triH} Z`}
            fill="none"
            stroke={DARK_CHASSIS}
            strokeWidth="0.8"
          />
        </pattern>
      </defs>

      {/* Outer chassis */}
      <rect x="0" y="0" width={width} height={height} fill={DARK_CHASSIS} />

      {/* Frame border */}
      <rect x={frameInset} y={frameInset} width={width - frameInset * 2} height={height - frameInset * 2} fill={DARK_CHASSIS} stroke={DARK_EDGE} strokeWidth="0.7" />

      {/* Mesh background */}
      <rect x={meshX} y={meshY} width={meshW} height={meshH} fill={DARK_OVERLAY} />

      {/* Triangle mesh pattern overlay */}
      <rect x={meshX} y={meshY} width={meshW} height={meshH} fill={`url(#${patternId})`} />

      {/* V-notch cutout at top center */}
      <path
        d={`M${notchX},${notchY} L${width / 2},${notchY + notchH} L${notchX + notchW},${notchY} Z`}
        fill={DARK_CHASSIS}
        stroke={DARK_EDGE}
        strokeWidth="0.7"
      />

      {/* Key lock mechanism */}
      <circle cx={lockCx} cy={lockCy} r="4" fill={DARK_CHASSIS} stroke={DARK_EDGE} strokeWidth="0.7" />
      {/* Keyhole */}
      <line x1={lockCx} y1={lockCy - 2} x2={lockCx} y2={lockCy + 2} stroke="#65686f" strokeWidth="1" strokeLinecap="round" />
      <line x1={lockCx - 1.5} y1={lockCy} x2={lockCx + 1.5} y2={lockCy} stroke="#65686f" strokeWidth="1" strokeLinecap="round" />

      {/* Silverstone logo text */}
      <text x={width / 2} y={notchY + notchH + 14} fill="#65686f" fontSize="7" fontFamily="system-ui" fontWeight="600" textAnchor="middle" letterSpacing="1.5">
        SILVERSTONE
      </text>

      {/* Bottom lip */}
      <rect x={frameInset} y={height - frameInset - 3} width={width - frameInset * 2} height={3} fill={DARK_OVERLAY} />
    </svg>
  );
}
