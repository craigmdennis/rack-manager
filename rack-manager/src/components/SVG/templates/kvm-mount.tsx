import type { ReactNode } from 'react';
import type { MountChoice } from '../../../types';
import { DEFAULT_MOUNT } from './kvm-mount-options';
import { DARK_CHASSIS, DARK_EDGE, DARK_OVERLAY, PORT_W, PORT_H, RJ45Port, UnifiDisplay } from './shared';

interface Props {
  width: number;
  height: number;
  name: string;
  mount?: MountChoice;
}

// One unit is about 1.1 mm.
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
const SCREEN = '#0d0e11';
// The KVM sits in the middle of the face to the right of the bay and its keystone.
const KVM_ZONE_X = 164;

const body = (x: number, y: number, w: number, h: number) => (
  <rect x={x} y={y} width={w} height={h} rx="3" fill={DARK_OVERLAY} stroke={DARK_EDGE} strokeWidth="0.7" />
);

/** Front face of each KVM: its size, and its drawing from the top-left corner. Screens are drawn empty. */
const KVM_FACES: Record<string, { w: number; h: number; draw: (x: number, y: number) => ReactNode }> = {
  // 43 x 31 mm, most of it a 1.69-inch screen.
  jetkvm: { w: 39, h: 28, draw: (x, y) => (
    <>
      {body(x, y, 39, 28)}
      <rect x={x + 4} y={y + 3} width="31" height="22" rx="1.5" fill={SCREEN} stroke={DARK_EDGE} strokeWidth="0.3" />
    </>
  ) },
  // 46 x 36 mm; its 78 mm is depth. The same display as every other UniFi device.
  unifi: { w: 42, h: 33, draw: (x, y) => (
    <>
      {body(x, y, 42, 33)}
      <UnifiDisplay x={x + 8.5} y={y + 4} size={25} />
    </>
  ) },
  // NanoKVM Pro Desk: 65 x 28 mm, a 1.47-inch screen and a control knob.
  nanokvm: { w: 59, h: 25, draw: (x, y) => (
    <>
      {body(x, y, 59, 25)}
      <rect x={x + 4} y={y + 4.5} width="30" height="16" rx="1.5" fill={SCREEN} stroke={DARK_EDGE} strokeWidth="0.3" />
      <circle cx={x + 46} cy={y + 12.5} r="6.5" fill={DARK_CHASSIS} stroke={DARK_EDGE} strokeWidth="0.7" />
    </>
  ) },
};

function Keystone({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <rect x={x} y={y} width={KEY_W} height={KEY_H} rx="1" fill={DARK_OVERLAY} stroke={DARK_EDGE} strokeWidth="0.5" />
      <RJ45Port x={x + (KEY_W - PORT_W) / 2} y={y + (KEY_H - PORT_H) / 2} />
    </g>
  );
}

/** NUC front: gloss lid, slate body, and the recessed strip with IR window, USB-C, USB-A, audio jack and power button. */
function Nuc({ x, y }: { x: number; y: number }) {
  const ioX = x + 8;
  const ioY = y + 15;
  return (
    <>
      <rect x={x} y={y} width={NUC_W} height={NUC_H} rx="2" fill={NUC_BODY} />
      <rect x={x} y={y} width={NUC_W} height="6" rx="2" fill={SCREEN} />
      <rect x={ioX} y={ioY} width={NUC_W - 16} height="18" rx="1" fill={SCREEN} />
      <circle cx={ioX + 13} cy={ioY + 8} r="3" fill={DARK_OVERLAY} />
      <rect x={ioX + 25} y={ioY + 10} width="8" height="3" rx="1.5" fill={DARK_OVERLAY} stroke={DARK_EDGE} strokeWidth="0.4" />
      <rect x={ioX + 40} y={ioY + 6} width="13" height="7" fill={DARK_OVERLAY} stroke={DARK_EDGE} strokeWidth="0.4" />
      <rect x={ioX + 41.5} y={ioY + 7.5} width="10" height="2.5" fill={USB_YELLOW} />
      <circle cx={ioX + 63} cy={ioY + 9.5} r="1.8" fill={DARK_OVERLAY} stroke={DARK_EDGE} strokeWidth="0.4" />
      <rect x={ioX + 74} y={ioY + 4} width="9" height="9" rx="1" fill={DARK_OVERLAY} stroke={DARK_EDGE} strokeWidth="0.4" />
      <path d={`M${ioX + 76.9} ${ioY + 7.2}a2.3 2.3 0 1 0 3.2 0M${ioX + 78.5} ${ioY + 6}v2.6`} fill="none" stroke={POWER_BLUE} strokeWidth="0.8" strokeLinecap="round" />
    </>
  );
}

/**
 * A 2U plate with a wide bay and one KVM position. `mount` says what each holds; an empty bay is
 * drawn as its recess, and an RJ45 keystone is drawn for each thing that is present.
 */
export function KvmMountSVG({ width, height, name, mount = DEFAULT_MOUNT }: Props) {
  const bayW = NUC_W + 2 * BAY_PAD;
  const bayH = NUC_H + 2 * BAY_PAD;
  const bayY = (height - bayH) / 2;
  const kvm = mount.kvm ? KVM_FACES[mount.kvm] : undefined;

  // The keystone sits above the KVM: the patch cable runs up to the patch panel.
  const keyY = (height - ((kvm?.h ?? 28) + ROW_GAP + KEY_H)) / 2;
  const kvmCx = (KVM_ZONE_X + width) / 2;

  return (
    <svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" role="img" aria-label={name}>
      <title>{name}</title>
      <rect x="0" y="0" width={width} height={height} fill={DARK_CHASSIS} />

      <rect x={BAY_X} y={bayY} width={bayW} height={bayH} rx="2" fill={DARK_OVERLAY} stroke={DARK_EDGE} strokeWidth="0.5" />
      {mount.bay === 'nuc' && (
        <>
          <Nuc x={BAY_X + BAY_PAD} y={bayY + BAY_PAD} />
          <Keystone x={BAY_X + bayW + 8} y={keyY} />
        </>
      )}

      {kvm && (
        <>
          <Keystone x={kvmCx - KEY_W / 2} y={keyY} />
          {kvm.draw(kvmCx - kvm.w / 2, keyY + KEY_H + ROW_GAP)}
        </>
      )}
    </svg>
  );
}
