import { DARK_CHASSIS, DARK_EDGE, DARK_OVERLAY } from './shared';

interface Props {
  width: number;
  height: number;
  name: string;
  productName: string;
}

export function RackmountPCSVG({ width, height, name, productName }: Props) {
  const driveBayH = Math.min(height / 3, 36);
  const driveBayW = 44;
  const numDriveBays = height >= 72 ? 2 : 1;

  // Extract brand from product name
  const brand = productName.split(' ')[0]?.toUpperCase() || 'RACKMOUNT';
  const model = productName.replace(/^[^ ]+ /, '').toUpperCase();

  return (
    <svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" role="img" aria-label={name}>
      <title>{name}</title>
      {/* Main chassis */}
      <rect x="0" y="0" width={width} height={height} fill={DARK_CHASSIS} />

      {/* Drive bays */}
      {Array.from({ length: numDriveBays }, (_, i) => {
        const y = 8 + i * (driveBayH + 8);
        return (
          <g key={i}>
            <rect x="10" y={y} width={driveBayW} height={driveBayH} rx="2" fill={DARK_OVERLAY} stroke={DARK_EDGE} strokeWidth="0.7" />
            <rect x="12" y={y + 2} width={driveBayW - 4} height={driveBayH / 2 - 3} rx="1" fill={DARK_CHASSIS} stroke={DARK_EDGE} strokeWidth="0.7" />
            <rect x="12" y={y + driveBayH / 2 + 1} width={driveBayW - 4} height={driveBayH / 2 - 3} rx="1" fill={DARK_CHASSIS} stroke={DARK_EDGE} strokeWidth="0.7" />
          </g>
        );
      })}

      {/* Power button */}
      <circle cx="80" cy={height / 2} r={Math.min(6, height / 8)} fill={DARK_CHASSIS} stroke={DARK_EDGE} strokeWidth="1" />
      <circle cx="80" cy={height / 2} r={Math.min(2, height / 16)} fill="#4a4" />

      {/* Ventilation slats */}
      <g transform={`translate(100, 10)`}>
        {Array.from({ length: 8 }, (_, i) => (
          <line key={i} x1={i * 4} y1="0" x2={i * 4} y2={height - 20} stroke={DARK_OVERLAY} strokeWidth="0.7" />
        ))}
      </g>

      {/* Branding */}
      <text x="160" y={height / 2 - 4} fill="#7a7d85" fontSize="11" fontFamily="system-ui" fontWeight="600">
        {brand}
      </text>
      <text x="160" y={height / 2 + 10} fill="#9a9da4" fontSize="8" fontFamily="system-ui">
        {model} · {name}
      </text>

      {/* I/O panel area */}
      <g transform={`translate(${width - 90}, 12)`}>
        <rect x="0" y="0" width="80" height={height - 24} rx="2" fill={DARK_OVERLAY} stroke={DARK_EDGE} strokeWidth="0.7" />
        {/* USB ports */}
        <rect x="6" y="6" width="12" height="8" rx="1" fill={DARK_CHASSIS} stroke={DARK_EDGE} strokeWidth="0.7" />
        <rect x="22" y="6" width="12" height="8" rx="1" fill={DARK_CHASSIS} stroke={DARK_EDGE} strokeWidth="0.7" />
        <rect x="38" y="6" width="12" height="8" rx="1" fill={DARK_CHASSIS} stroke={DARK_EDGE} strokeWidth="0.7" />
        {/* Long slot (GPU area) */}
        {height > 48 && (
          <>
            <rect x="6" y="20" width="44" height="12" rx="1" fill={DARK_CHASSIS} stroke={DARK_EDGE} strokeWidth="0.7" />
            {/* Expansion slots */}
            {Array.from({ length: Math.min(3, Math.floor((height - 70) / 28) + 1) }, (_, i) => (
              <rect key={i} x={6 + i * 24} y="38" width="20" height={Math.min(28, height - 74)} rx="1" fill={DARK_CHASSIS} stroke={DARK_EDGE} strokeWidth="0.7" />
            ))}
          </>
        )}
      </g>
    </svg>
  );
}
