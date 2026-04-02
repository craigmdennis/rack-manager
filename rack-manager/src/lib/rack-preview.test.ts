import { describe, it, expect } from 'vitest';
import { buildRackSegments } from './rack-preview';
import type { Device } from '../types';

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
