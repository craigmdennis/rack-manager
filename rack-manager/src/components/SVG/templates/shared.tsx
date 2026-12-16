/**
 * UniFi touchscreen, simplified: a black square with a blue ring, the same on every UniFi device.
 * About 22 mm across, 5.5 mm from the left edge of the face, centred vertically (measured from a
 * product photo of the UDM Pro; units are about 1.1 mm). No text and no status dots.
 * The generation prompt in server/generate-svg.mjs carries the same markup; keep the two equal.
 */
/**
 * The three greys of every dark device, so the rack reads as one set. The generation prompt in
 * server/generate-svg.mjs carries the same values; keep them equal.
 */
export const DARK_CHASSIS = '#2d2f34'; // body, frames and raised parts
export const DARK_OVERLAY = '#16171a'; // vents, grids, patterns and recesses
export const DARK_EDGE = '#46494f'; // outlines

/** Panel colour of every Ubiquiti device; the generation prompt carries the same value. */
export const UNIFI_CHASSIS = '#d4d4d4';
export const UNIFI_DISPLAY_SIZE = 20;
export const UNIFI_DISPLAY_X = 5;

export function UnifiDisplay({ x, y, size }: { x: number; y: number; size: number }) {
  return (
    <g transform={`translate(${x},${y})`}>
      <rect width={size} height={size} rx={size * 0.08} fill="#16171a" />
      <circle cx={size / 2} cy={size / 2} r={size * 0.2} fill="none" stroke="#5b9bff" strokeWidth={size * 0.035} />
      <circle cx={size / 2} cy={size / 2} r={size * 0.1} fill="#3a3f4d" />
    </g>
  );
}

/**
 * Fixed connector sizes, in drawing units of about 1.1 mm. RJ45: 13.97 mm pitch. SFP: 16.25 mm pitch.
 * The generation prompt in server/generate-svg.mjs carries the same markup; keep the two equal.
 * Adjacent ports touch, so the gaps are 0; a template may add its own gap between rows for LEDs.
 */
export const PORT_W = 12.7;
export const PORT_H = 10.5;
export const PORT_GAP_X = 0;
export const PORT_GAP_Y = 0;
export const SFP_W = 14.8;
export const SFP_H = 10.2;

const PORT_OPENING = '#16171a';
const frameFill = (variant: 'dark' | 'light') => (variant === 'dark' ? '#3d4045' : '#b8bbc0');

/** RJ45 jack: frame, opening and latch notch. `variant` is the frame colour, for dark or light chassis. */
export function RJ45Port({ x, y, variant = 'dark', notch = 'up' }: { x: number; y: number; variant?: 'dark' | 'light'; notch?: 'up' | 'down' }) {
  return (
    <g transform={`translate(${x},${y})`}>
      <rect width={PORT_W} height={PORT_H} fill={frameFill(variant)} />
      <path d={notch === 'up' ? 'M1 2.2h2.5v-1.4h5.7v1.4h2.5v7.6H1z' : 'M1 0.7h10.7v7.6h-2.5v1.4h-5.7v-1.4H1z'} fill={PORT_OPENING} />
    </g>
  );
}

/** SFP / SFP+ cage. */
export function SFPPort({ x, y, variant = 'dark' }: { x: number; y: number; variant?: 'dark' | 'light' }) {
  return (
    <g transform={`translate(${x},${y})`}>
      <rect width={SFP_W} height={SFP_H} fill={frameFill(variant)} />
      <rect x={1} y={1} width={SFP_W - 2} height={SFP_H - 2} fill={PORT_OPENING} />
    </g>
  );
}
