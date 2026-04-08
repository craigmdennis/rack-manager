import { useId } from 'react';

interface Props {
  width: number;
  height: number;
  name: string;
}

export function AcInfinityCloudplateSVG({ width, height, name }: Props) {
  const patternId = useId();
  const cy = height / 2;

  // Grille sections: left (2 fans), right (1 fan), center LCD
  const grillePad = 8;
  const lcdW = 80;
  const lcdH = Math.min(height - 12, 34);
  const lcdX = width / 2 - lcdW / 2;
  const lcdY = cy - lcdH / 2;

  const leftGrilleX = grillePad;
  const leftGrilleW = lcdX - grillePad - 6;
  const rightGrilleX = lcdX + lcdW + 6;
  const rightGrilleW = width - rightGrilleX - grillePad;
  const grilleH = height - 10;
  const grilleY = 5;

  // Fan sizing scales with U height
  const fanR = Math.min(grilleH / 2 - 3, 14);

  // Slat pattern
  const slatCount = Math.max(3, Math.floor(grilleH / 5));
  const slatGap = grilleH / (slatCount + 1);

  // Fan positions: 2 per side, evenly spaced
  const fanPositions = [0.3, 0.7];

  return (
    <svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="xMidYMid meet" role="img" aria-label={name}>
      <title>{name}</title>

      {/* Brushed dark chassis */}
      <rect x={0} y={0} width={width} height={height} rx={2} fill="#1a1a1a" />
      <defs>
        <pattern id={patternId} width="2" height="2" patternUnits="userSpaceOnUse">
          <line x1="0" y1="0" x2="2" y2="0" stroke="#222" strokeWidth="0.3" />
        </pattern>
      </defs>
      <rect x={0} y={0} width={width} height={height} rx={2} fill={`url(#${patternId})`} opacity="0.5" />

      {/* Left grille (2 fans) */}
      <rect x={leftGrilleX} y={grilleY} width={leftGrilleW} height={grilleH} rx={2} fill="#111" stroke="#333" strokeWidth="0.5" />
      {Array.from({ length: slatCount }, (_, i) => {
        const sy = grilleY + slatGap * (i + 1);
        return (
          <line key={`ls-${i}`} x1={leftGrilleX + 3} y1={sy} x2={leftGrilleX + leftGrilleW - 3} y2={sy} stroke="#2a2a2a" strokeWidth="1.2" strokeLinecap="round" />
        );
      })}
      {fanPositions.map((pos, i) => (
        <g key={`lf-${i}`}>
          <circle cx={leftGrilleX + leftGrilleW * pos} cy={cy} r={fanR} fill="none" stroke="#333" strokeWidth="0.8" />
          <circle cx={leftGrilleX + leftGrilleW * pos} cy={cy} r={fanR * 0.4} fill="none" stroke="#2a2a2a" strokeWidth="0.5" />
        </g>
      ))}

      {/* Right grille (2 fans) */}
      <rect x={rightGrilleX} y={grilleY} width={rightGrilleW} height={grilleH} rx={2} fill="#111" stroke="#333" strokeWidth="0.5" />
      {Array.from({ length: slatCount }, (_, i) => {
        const sy = grilleY + slatGap * (i + 1);
        return (
          <line key={`rs-${i}`} x1={rightGrilleX + 3} y1={sy} x2={rightGrilleX + rightGrilleW - 3} y2={sy} stroke="#2a2a2a" strokeWidth="1.2" strokeLinecap="round" />
        );
      })}
      {fanPositions.map((pos, i) => (
        <g key={`rf-${i}`}>
          <circle cx={rightGrilleX + rightGrilleW * pos} cy={cy} r={fanR} fill="none" stroke="#333" strokeWidth="0.8" />
          <circle cx={rightGrilleX + rightGrilleW * pos} cy={cy} r={fanR * 0.4} fill="none" stroke="#2a2a2a" strokeWidth="0.5" />
        </g>
      ))}

      {/* Center LCD controller */}
      <rect x={lcdX} y={lcdY} width={lcdW} height={lcdH} rx={3} fill="#0a0a0a" stroke="#333" strokeWidth="0.7" />

      {/* LCD screen */}
      {(() => {
        const screenPad = 4;
        const screenX = lcdX + screenPad;
        const screenY = lcdY + screenPad;
        const screenW = lcdW - screenPad * 2;
        const screenH = lcdH - screenPad * 2;
        return (
          <g>
            <rect x={screenX} y={screenY} width={screenW} height={screenH} rx={1} fill="#0a1a2a" />
            {/* PROBE temp */}
            <text x={screenX + 3} y={screenY + 5} fill="#5588aa" fontSize="2.5" fontFamily="system-ui">PROBE</text>
            <text x={screenX + 3} y={screenY + screenH * 0.55} fill="#88ccff" fontSize="8" fontFamily="monospace" fontWeight="700">93</text>
            <text x={screenX + 19} y={screenY + screenH * 0.35} fill="#88ccff" fontSize="3" fontFamily="monospace">F</text>
            {/* SETTING */}
            <text x={screenX + screenW * 0.45} y={screenY + 5} fill="#5588aa" fontSize="2.5" fontFamily="system-ui">SETTING</text>
            <text x={screenX + screenW * 0.45} y={screenY + screenH * 0.45} fill="#6699bb" fontSize="5" fontFamily="monospace">85F</text>
            {/* SPEED */}
            <text x={screenX + screenW * 0.78} y={screenY + 5} fill="#5588aa" fontSize="2.5" fontFamily="system-ui">SPEED</text>
            <text x={screenX + screenW * 0.82} y={screenY + screenH * 0.45} fill="#6699bb" fontSize="5" fontFamily="monospace">6</text>
            {/* SMART indicator */}
            <rect x={screenX + 3} y={screenY + screenH - 7} width="14" height="5" rx="1" fill="none" stroke="#5588aa" strokeWidth="0.5" />
            <text x={screenX + 10} y={screenY + screenH - 3.5} fill="#5588aa" fontSize="3" fontFamily="system-ui" textAnchor="middle">SMART</text>
          </g>
        );
      })()}

      {/* Up/down buttons */}
      <polygon points={`${lcdX + lcdW - 10},${lcdY + 6} ${lcdX + lcdW - 7},${lcdY + 10} ${lcdX + lcdW - 13},${lcdY + 10}`} fill="#444" />
      <polygon points={`${lcdX + lcdW - 10},${lcdY + lcdH - 6} ${lcdX + lcdW - 7},${lcdY + lcdH - 10} ${lcdX + lcdW - 13},${lcdY + lcdH - 10}`} fill="#444" />

      {/* AC INFINITY branding */}
      <text x={width / 2} y={height - 3} fill="#555" fontSize="5" fontFamily="system-ui" fontWeight="500" textAnchor="middle" letterSpacing="1.5">
        AC INFINITY
      </text>
    </svg>
  );
}
