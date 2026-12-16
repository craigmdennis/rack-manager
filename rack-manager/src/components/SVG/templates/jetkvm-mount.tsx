import { DARK_CHASSIS, DARK_EDGE, DARK_OVERLAY, PORT_W, PORT_H, RJ45Port } from './shared';

interface Props {
  width: number;
  height: number;
  name: string;
}

// One unit is about 1.1 mm. A JetKVM's face is about 43 x 31 mm, most of it a 1.69-inch screen.
const KVM_W = 39;
const KVM_H = 28;
const KVM_COUNT = 4;
// A keystone opening is about 15 x 17 mm; each one holds an RJ45 coupler.
const KEY_W = 16;
const KEY_H = 18;
const ROW_GAP = 10;
// Tall Intel NUC: 117 x 51 mm.
const NUC_W = 106;
const NUC_H = 46;
const BAY_X = 12;
const BAY_PAD = 3;
// The only colours on the face: the NUC's yellow USB-A port and its lit power button.
const NUC_BODY = '#3a3d47';
const USB_YELLOW = '#e8a020';
const POWER_BLUE = '#5b9bff';
// The JetKVMs share the face to the right of the NUC bay and its keystone.
const KVM_ZONE_X = 164;

function Keystone({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <rect x={x} y={y} width={KEY_W} height={KEY_H} rx="1" fill={DARK_OVERLAY} stroke={DARK_EDGE} strokeWidth="0.5" />
      <RJ45Port x={x + (KEY_W - PORT_W) / 2} y={y + (KEY_H - PORT_H) / 2} />
    </g>
  );
}

/** A 2U plate: a tall Intel NUC in a bay, four JetKVMs, and an RJ45 keystone for each of the five. */
export function JetKvmMountSVG({ width, height, name }: Props) {
  const bayW = NUC_W + 2 * BAY_PAD;
  const bayH = NUC_H + 2 * BAY_PAD;
  const bayY = (height - bayH) / 2;
  const nucX = BAY_X + BAY_PAD;
  const nucY = bayY + BAY_PAD;
  const ioX = nucX + 8;
  const ioY = nucY + 15;

  // Keystones sit above the JetKVMs: the patch cables run up to the patch panel.
  const keyY = (height - (KVM_H + ROW_GAP + KEY_H)) / 2;
  const kvmY = keyY + KEY_H + ROW_GAP;
  const pitch = (width - KVM_ZONE_X) / KVM_COUNT;

  return (
    <svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" role="img" aria-label={name}>
      <title>{name}</title>
      <rect x="0" y="0" width={width} height={height} fill={DARK_CHASSIS} />

      {/* NUC bay */}
      <rect x={BAY_X} y={bayY} width={bayW} height={bayH} rx="2" fill={DARK_OVERLAY} stroke={DARK_EDGE} strokeWidth="0.5" />

      {/* NUC front: gloss lid, slate body, and the recessed strip with IR window, USB-C, USB-A, audio jack and power button */}
      <rect x={nucX} y={nucY} width={NUC_W} height={NUC_H} rx="2" fill={NUC_BODY} />
      <rect x={nucX} y={nucY} width={NUC_W} height="6" rx="2" fill="#0d0e11" />
      <rect x={ioX} y={ioY} width={NUC_W - 16} height="18" rx="1" fill="#0d0e11" />
      <circle cx={ioX + 13} cy={ioY + 8} r="3" fill={DARK_OVERLAY} />
      <rect x={ioX + 25} y={ioY + 10} width="8" height="3" rx="1.5" fill={DARK_OVERLAY} stroke={DARK_EDGE} strokeWidth="0.4" />
      <rect x={ioX + 40} y={ioY + 6} width="13" height="7" fill={DARK_OVERLAY} stroke={DARK_EDGE} strokeWidth="0.4" />
      <rect x={ioX + 41.5} y={ioY + 7.5} width="10" height="2.5" fill={USB_YELLOW} />
      <circle cx={ioX + 63} cy={ioY + 9.5} r="1.8" fill={DARK_OVERLAY} stroke={DARK_EDGE} strokeWidth="0.4" />
      <rect x={ioX + 74} y={ioY + 4} width="9" height="9" rx="1" fill={DARK_OVERLAY} stroke={DARK_EDGE} strokeWidth="0.4" />
      <path d={`M${ioX + 76.9} ${ioY + 7.2}a2.3 2.3 0 1 0 3.2 0M${ioX + 78.5} ${ioY + 6}v2.6`} fill="none" stroke={POWER_BLUE} strokeWidth="0.8" strokeLinecap="round" />

      <Keystone x={BAY_X + bayW + 8} y={keyY} />

      {Array.from({ length: KVM_COUNT }, (_, i) => {
        const cx = KVM_ZONE_X + pitch * (i + 0.5);
        const x = cx - KVM_W / 2;
        return (
          <g key={i}>
            <rect x={x} y={kvmY} width={KVM_W} height={KVM_H} rx="3" fill={DARK_OVERLAY} stroke={DARK_EDGE} strokeWidth="0.7" />
            {/* Screen, drawn empty like every other screen. */}
            <rect x={x + 4} y={kvmY + 3} width={KVM_W - 8} height={KVM_H - 6} rx="1.5" fill="#0d0e11" stroke={DARK_EDGE} strokeWidth="0.3" />
            <Keystone x={cx - KEY_W / 2} y={keyY} />
          </g>
        );
      })}
    </svg>
  );
}
