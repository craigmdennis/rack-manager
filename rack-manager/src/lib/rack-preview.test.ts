import { describe, it, expect } from 'vitest';
import { buildRackSegments, computePreview } from './rack-preview';
import type { Device, RackSlot } from '../types';

const devices: Record<string, Device> = {
  switch: { id: 'switch', name: 'Switch', productName: 'Switch', type: 'network', uSize: 1, system: null },
  server: { id: 'server', name: 'Server', productName: 'Server', type: 'system', uSize: 2, system: null },
  ups: { id: 'ups', name: 'UPS', productName: 'UPS', type: 'power', uSize: 2, system: null },
};

describe('buildRackSegments', () => {
  it('builds segments from slots with gap', () => {
    const slots = [
      { startU: 1, deviceId: 'switch' },
      { startU: 4, deviceId: 'server' },
    ];
    const segments = buildRackSegments(slots, devices, 7);
    expect(segments).toEqual([
      { type: 'device', slot: { startU: 1, deviceId: 'switch' }, device: devices.switch },
      { type: 'gap', startU: 2, uCount: 2 },
      { type: 'device', slot: { startU: 4, deviceId: 'server' }, device: devices.server },
      { type: 'gap', startU: 6, uCount: 2 },
    ]);
  });

  it('handles adjacent devices with no gap', () => {
    const slots = [
      { startU: 1, deviceId: 'switch' },
      { startU: 2, deviceId: 'server' },
    ];
    const segments = buildRackSegments(slots, devices, 5);
    expect(segments).toEqual([
      { type: 'device', slot: { startU: 1, deviceId: 'switch' }, device: devices.switch },
      { type: 'device', slot: { startU: 2, deviceId: 'server' }, device: devices.server },
      { type: 'gap', startU: 4, uCount: 2 },
    ]);
  });

  it('handles empty rack', () => {
    const segments = buildRackSegments([], devices, 5);
    expect(segments).toEqual([
      { type: 'gap', startU: 1, uCount: 5 },
    ]);
  });

  it('handles full rack with no trailing gap', () => {
    const slots = [
      { startU: 1, deviceId: 'switch' },
      { startU: 2, deviceId: 'server' },
    ];
    const segments = buildRackSegments(slots, devices, 3);
    expect(segments).toEqual([
      { type: 'device', slot: { startU: 1, deviceId: 'switch' }, device: devices.switch },
      { type: 'device', slot: { startU: 2, deviceId: 'server' }, device: devices.server },
    ]);
  });
});

describe('computePreview', () => {
  const devices: Record<string, Device> = {
    sw: { id: 'sw', name: 'Switch', productName: '', type: 'network', uSize: 1, system: null },
    srv: { id: 'srv', name: 'Server', productName: '', type: 'system', uSize: 2, system: null },
    ups: { id: 'ups', name: 'UPS', productName: '', type: 'power', uSize: 2, system: null },
  }

  it('places device into an empty gap', () => {
    // sw at U1, gap U2-U3, srv at U4-U5, totalU=5
    const slots: RackSlot[] = [
      { startU: 1, deviceId: 'sw' },
      { startU: 4, deviceId: 'srv' },
    ]
    // Move sw from U1 to U2 (into the gap)
    const result = computePreview(slots, devices, 5, 'sw', 2)
    expect(result).not.toBeNull()
    expect(result).toEqual(
      expect.arrayContaining([
        { startU: 2, deviceId: 'sw' },
        { startU: 4, deviceId: 'srv' },
      ]),
    )
    expect(result).toHaveLength(2)
  })

  it('returns same positions when target equals current', () => {
    const slots: RackSlot[] = [
      { startU: 1, deviceId: 'sw' },
      { startU: 4, deviceId: 'srv' },
    ]
    const result = computePreview(slots, devices, 5, 'sw', 1)
    expect(result).toEqual(slots)
  })

  it('pushes overlapping device down', () => {
    // sw at U1, srv at U2-U3, totalU=5
    const slots: RackSlot[] = [
      { startU: 1, deviceId: 'sw' },
      { startU: 2, deviceId: 'srv' },
    ]
    // Move sw to U2, pushing srv down to U3
    const result = computePreview(slots, devices, 5, 'sw', 2, 'down')
    expect(result).not.toBeNull()
    expect(result).toEqual(
      expect.arrayContaining([
        { startU: 2, deviceId: 'sw' },
        { startU: 3, deviceId: 'srv' },
      ]),
    )
    expect(result).toHaveLength(2)
  })

  it('pushes overlapping device up', () => {
    // sw at U3, srv at U4-U5, totalU=7
    const slots2: RackSlot[] = [
      { startU: 3, deviceId: 'sw' },
      { startU: 4, deviceId: 'srv' },
    ]
    // Move srv to U3, pushing sw up to U2
    const result = computePreview(slots2, devices, 7, 'srv', 3, 'up')
    expect(result).not.toBeNull()
    expect(result).toEqual(
      expect.arrayContaining([
        { startU: 2, deviceId: 'sw' },
        { startU: 3, deviceId: 'srv' },
      ]),
    )
    expect(result).toHaveLength(2)
  })

  it('cascades push through multiple devices', () => {
    // sw at U1, srv at U2-U3, ups at U4-U5, totalU=7
    const slots: RackSlot[] = [
      { startU: 1, deviceId: 'sw' },
      { startU: 2, deviceId: 'srv' },
      { startU: 4, deviceId: 'ups' },
    ]
    // Move ups to U2, push down: srv pushed to U4
    const result = computePreview(slots, devices, 7, 'ups', 2, 'down')
    expect(result).not.toBeNull()
    expect(result).toEqual(
      expect.arrayContaining([
        { startU: 1, deviceId: 'sw' },
        { startU: 2, deviceId: 'ups' },
        { startU: 4, deviceId: 'srv' },
      ]),
    )
    expect(result).toHaveLength(3)
  })

  it('rejects move that would overflow the rack (push down)', () => {
    // sw at U1, srv at U2-U3, ups at U4-U5, totalU=5
    const slots: RackSlot[] = [
      { startU: 1, deviceId: 'sw' },
      { startU: 2, deviceId: 'srv' },
      { startU: 4, deviceId: 'ups' },
    ]
    // Move sw to U4, pushing ups down -- ups is 2U so needs U5-U6, totalU=5 -> overflow
    const result = computePreview(slots, devices, 5, 'sw', 4, 'down')
    expect(result).toBeNull()
  })

  it('rejects move that would overflow the rack (push up)', () => {
    // sw at U1, srv at U2-U3, totalU=3
    const slots: RackSlot[] = [
      { startU: 1, deviceId: 'sw' },
      { startU: 2, deviceId: 'srv' },
    ]
    // Move srv to U1, pushing sw up -- but sw can't go above U1
    const result = computePreview(slots, devices, 3, 'srv', 1, 'up')
    expect(result).toBeNull()
  })
})
