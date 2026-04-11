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
  pushDirection: 'up' | 'down' = 'down',
): RackSlot[] | null {
  const otherSlots = slots.filter((s) => s.deviceId !== movedDeviceId)
  const movedDevice = devices[movedDeviceId]
  if (!movedDevice) return null

  const movedEnd = targetStartU + movedDevice.uSize - 1

  // Bounds check
  if (targetStartU < 1 || movedEnd > totalU) return null

  // Build mutable array of positioned slots (excluding moved device)
  const positioned = otherSlots.map((s) => ({ ...s }))

  // Place the moved device
  positioned.push({ startU: targetStartU, deviceId: movedDeviceId })

  // Resolve overlaps by pushing in the specified direction
  if (pushDirection === 'down') {
    // Sort by startU ascending; moved device wins ties so others get pushed
    positioned.sort((a, b) => {
      if (a.startU !== b.startU) return a.startU - b.startU
      // moved device has priority — put it first
      if (a.deviceId === movedDeviceId) return -1
      if (b.deviceId === movedDeviceId) return 1
      return 0
    })
    for (let i = 0; i < positioned.length - 1; i++) {
      const current = positioned[i]
      const currentDevice = devices[current.deviceId]
      const currentEnd = current.startU + currentDevice.uSize - 1
      const next = positioned[i + 1]
      if (next.startU <= currentEnd) {
        next.startU = currentEnd + 1
      }
    }
  } else {
    // Push up: sort descending by startU, push overlapping devices upward
    positioned.sort((a, b) => {
      if (a.startU !== b.startU) return b.startU - a.startU
      // moved device has priority — put it first (highest startU wins)
      if (a.deviceId === movedDeviceId) return -1
      if (b.deviceId === movedDeviceId) return 1
      return 0
    })
    for (let i = 0; i < positioned.length - 1; i++) {
      const current = positioned[i]
      const next = positioned[i + 1] // next is above current (lower startU)
      const nextDevice = devices[next.deviceId]
      const nextEnd = next.startU + nextDevice.uSize - 1
      if (nextEnd >= current.startU) {
        next.startU = current.startU - nextDevice.uSize
      }
    }
  }

  // Validate all devices fit within rack
  for (const slot of positioned) {
    const dev = devices[slot.deviceId]
    if (slot.startU < 1 || slot.startU + dev.uSize - 1 > totalU) {
      return null
    }
  }

  positioned.sort((a, b) => a.startU - b.startU)
  return positioned
}
