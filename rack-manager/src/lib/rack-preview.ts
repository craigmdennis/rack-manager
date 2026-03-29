import type { RackSlot, Device } from '../types';

export interface PreviewResult {
  slots: RackSlot[];
  valid: boolean;
}

export type RackSegment =
  | { type: 'device'; slot: RackSlot; device: Device }
  | { type: 'gap'; startU: number; uCount: number };

/**
 * Compute what the rack layout would look like if `draggedDeviceId`
 * were placed at `targetU`. Overlapping neighbors are pushed down.
 * Returns { valid: false } if the result would overflow totalU.
 */
export function computePreview(
  currentSlots: RackSlot[],
  devices: Record<string, Device>,
  draggedDeviceId: string,
  targetU: number,
  totalU: number,
): PreviewResult {
  const without = currentSlots.filter((s) => s.deviceId !== draggedDeviceId);
  const preview = [...without, { startU: targetU, deviceId: draggedDeviceId }];
  // Sort by startU, but dragged device wins ties so it takes the target slot
  preview.sort((a, b) => {
    if (a.startU !== b.startU) return a.startU - b.startU;
    if (a.deviceId === draggedDeviceId) return -1;
    if (b.deviceId === draggedDeviceId) return 1;
    return 0;
  });

  for (let i = 1; i < preview.length; i++) {
    const prev = preview[i - 1];
    const prevDevice = devices[prev.deviceId];
    if (!prevDevice) continue;
    const prevEnd = prev.startU + prevDevice.uSize;
    if (preview[i].startU < prevEnd) {
      preview[i] = { ...preview[i], startU: prevEnd };
    }
  }

  const last = preview[preview.length - 1];
  const lastDevice = devices[last.deviceId];
  if (lastDevice && last.startU + lastDevice.uSize - 1 > totalU) {
    return { slots: currentSlots, valid: false };
  }

  return { slots: preview, valid: true };
}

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
