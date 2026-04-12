/** Shared UniFi square LED display */
export function UnifiDisplay({ x, y, size }: { x: number; y: number; size: number }) {
  const cx = x + size / 2;
  const cy = y + size / 2;
  return (
    <g>
      <rect x={x} y={y} width={size} height={size} rx="3" fill="#1a2744" stroke="#2a3a5a" strokeWidth="0.7" />
      <rect x={x + 2} y={y + 2} width={size - 4} height={size - 4} rx="2" fill="#1e2d4d" />
      <circle cx={cx} cy={cy + 2} r={size * 0.18} fill="none" stroke="#4488ff" strokeWidth="1" opacity="0.8" />
      <circle cx={cx} cy={cy + 2} r="1.5" fill="#4488ff" opacity="0.9" />
      <rect x={x + 5} y={y + 5} width="4" height="3" rx="0.5" fill="#4488ff" opacity="0.5" />
      <rect x={x + 5} y={y + 10} width="4" height="3" rx="0.5" fill="#4488ff" opacity="0.4" />
      <circle cx={x + size - 7} cy={y + 7} r="1.5" fill="#4488ff" opacity="0.4" />
    </g>
  );
}

/** Standardized RJ45 port dimensions */
export const PORT_W = 8;
export const PORT_H = 6;
export const PORT_GAP_X = 2;
export const PORT_GAP_Y = 2;

/** Canonical RJ45 jack with housing, opening, and tab notch */
export function RJ45Port({ x, y, variant = 'dark' }: { x: number; y: number; variant?: 'dark' | 'light' }) {
  const housing = variant === 'dark'
    ? { fill: '#1e1e1e', stroke: '#555' }
    : { fill: '#222', stroke: '#444' };
  const opening = variant === 'dark' ? '#111' : '#1a1a1a';
  const tab = variant === 'dark' ? '#333' : '#2a2a2a';
  return (
    <g>
      <rect x={x} y={y} width={PORT_W} height={PORT_H} rx={0.5} fill={housing.fill} stroke={housing.stroke} strokeWidth={0.6} />
      <rect x={x + 1.5} y={y + 0.8} width={PORT_W - 3} height={PORT_H - 2} rx={0.3} fill={opening} />
      <rect x={x + 2.5} y={y + PORT_H - 2} width={3} height={1} rx={0.2} fill={tab} />
    </g>
  );
}
