import type { RackSlot, Device } from '../types';

export type RackSegment =
  | { type: 'device'; slot: RackSlot; device: Device }
  | { type: 'gap'; startU: number; uCount: number };

/**
 * Build an ordered list of visual segments (devices and gaps) from slots.
 * Used by RackView to render the rack layout.
 */
export function buildRackSegments(
  slots: RackSlot[],
  devices: Record<string, Device>,
  totalU: number,
): RackSegment[] {
  const segments: RackSegment[] = [];
  let currentU = 1;

  const sorted = [...slots].sort((a, b) => a.startU - b.startU);

  for (const slot of sorted) {
    const device = devices[slot.deviceId];
    if (!device) continue;

    if (slot.startU > currentU) {
      segments.push({ type: 'gap', startU: currentU, uCount: slot.startU - currentU });
    }

    segments.push({ type: 'device', slot, device });
    currentU = slot.startU + device.uSize;
  }

  if (currentU <= totalU) {
    segments.push({ type: 'gap', startU: currentU, uCount: totalU - currentU + 1 });
  }

  return segments;
}

export function computePreview(
  slots: RackSlot[],
  devices: Record<string, Device>,
  totalU: number,
  movedDeviceId: string,
  targetStartU: number,
): RackSlot[] | null {
  // Remove the moved device, keep others
  const otherSlots = slots.filter((s) => s.deviceId !== movedDeviceId)
  const movedDevice = devices[movedDeviceId]
  if (!movedDevice) return null

  const movedEnd = targetStartU + movedDevice.uSize - 1

  // Bounds check
  if (targetStartU < 1 || movedEnd > totalU) return null

  // Place the moved device
  const newSlots: RackSlot[] = [
    ...otherSlots,
    { startU: targetStartU, deviceId: movedDeviceId },
  ]

  // Sort by startU
  newSlots.sort((a, b) => a.startU - b.startU)

  return newSlots
}
