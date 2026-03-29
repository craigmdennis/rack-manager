import { describe, it, expect } from 'vitest';
import { computePreview, buildRackSegments } from './rack-preview';
import type { Device } from '../types';

const devices: Record<string, Device> = {
  switch: { id: 'switch', name: 'Switch', productName: 'Switch', type: 'network', uSize: 1, system: null },
  server: { id: 'server', name: 'Server', productName: 'Server', type: 'system', uSize: 2, system: null },
  ups: { id: 'ups', name: 'UPS', productName: 'UPS', type: 'power', uSize: 2, system: null },
};

describe('computePreview', () => {
  it('moves device into empty gap without shifting neighbors', () => {
    const slots = [
      { startU: 1, deviceId: 'switch' },
      { startU: 4, deviceId: 'server' },
      { startU: 6, deviceId: 'ups' },
    ];
    const result = computePreview(slots, devices, 'ups', 2, 10);
    expect(result.valid).toBe(true);
    expect(result.slots).toEqual([
      { startU: 1, deviceId: 'switch' },
      { startU: 2, deviceId: 'ups' },
      { startU: 4, deviceId: 'server' },
    ]);
  });

  it('pushes neighbors down when device overlaps', () => {
    const slots = [
      { startU: 1, deviceId: 'switch' },
      { startU: 2, deviceId: 'server' },
      { startU: 6, deviceId: 'ups' },
    ];
    const result = computePreview(slots, devices, 'ups', 2, 10);
    expect(result.valid).toBe(true);
    expect(result.slots).toEqual([
      { startU: 1, deviceId: 'switch' },
      { startU: 2, deviceId: 'ups' },
      { startU: 4, deviceId: 'server' },
    ]);
  });

  it('cascades push through multiple devices', () => {
    const slots = [
      { startU: 1, deviceId: 'switch' },
      { startU: 2, deviceId: 'server' },
      { startU: 4, deviceId: 'ups' },
    ];
    const result = computePreview(slots, devices, 'ups', 1, 10);
    expect(result.valid).toBe(true);
    expect(result.slots).toEqual([
      { startU: 1, deviceId: 'ups' },
      { startU: 3, deviceId: 'switch' },
      { startU: 4, deviceId: 'server' },
    ]);
  });

  it('rejects when push would exceed totalU', () => {
    const slots = [
      { startU: 1, deviceId: 'switch' },
      { startU: 2, deviceId: 'server' },
      { startU: 4, deviceId: 'ups' },
    ];
    const result = computePreview(slots, devices, 'ups', 1, 4);
    expect(result.valid).toBe(false);
    expect(result.slots).toEqual(slots);
  });

  it('handles move to end of rack', () => {
    const slots = [
      { startU: 1, deviceId: 'switch' },
      { startU: 2, deviceId: 'ups' },
    ];
    const result = computePreview(slots, devices, 'ups', 8, 10);
    expect(result.valid).toBe(true);
    expect(result.slots).toEqual([
      { startU: 1, deviceId: 'switch' },
      { startU: 8, deviceId: 'ups' },
    ]);
  });

  it('no-ops when device is moved to its current position', () => {
    const slots = [
      { startU: 1, deviceId: 'switch' },
      { startU: 4, deviceId: 'ups' },
    ];
    const result = computePreview(slots, devices, 'ups', 4, 10);
    expect(result.valid).toBe(true);
    expect(result.slots).toEqual([
      { startU: 1, deviceId: 'switch' },
      { startU: 4, deviceId: 'ups' },
    ]);
  });

  it('rejects when device would extend past totalU even without neighbors', () => {
    const slots = [
      { startU: 1, deviceId: 'switch' },
      { startU: 3, deviceId: 'ups' },
    ];
    const result = computePreview(slots, devices, 'ups', 9, 9);
    expect(result.valid).toBe(false);
    expect(result.slots).toEqual(slots);
  });
});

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
