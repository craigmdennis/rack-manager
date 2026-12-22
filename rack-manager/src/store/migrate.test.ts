import './test-setup';
import { describe, it, expect } from 'vitest';
import { migrateData } from './store';
import type { AppData } from '../types';

const EMPTY_RACK = { totalU: 10, slots: [] };

function asAppData(raw: unknown): AppData {
  return raw as AppData;
}

describe('migrateData', () => {
  it('converts nested system.components into flat top-level components', () => {
    const input = asAppData({
      rack: EMPTY_RACK,
      devices: {
        gamer: {
          id: 'gamer',
          name: 'Gamer',
          productName: 'Gamer',
          type: 'system',
          uSize: 4,
          system: {
            user: 'Craig',
            status: 'active',
            components: { cpu: 'Intel i7', gpu: 'RTX 3080', ram: null },
            peripherals: [],
          },
        },
      },
      games: {},
      components: {},
    });

    const out = migrateData(input);

    expect(out.devices.gamer.system).toEqual({ user: 'Craig', status: 'active' });
    const comps = Object.values(out.components);
    expect(comps).toHaveLength(2);
    expect(comps.find((c) => c.type === 'CPU')?.name).toBe('Intel i7');
    expect(comps.find((c) => c.type === 'GPU')?.name).toBe('RTX 3080');
    expect(comps.every((c) => c.systemId === 'gamer')).toBe(true);
    expect(comps.every((c) => c.owned === true)).toBe(true);
  });

  it('marks components as not owned when the system is in planning', () => {
    const input = asAppData({
      rack: EMPTY_RACK,
      devices: {
        wife: {
          id: 'wife',
          name: 'Wife Build',
          productName: 'Wife Build',
          type: 'system',
          uSize: 4,
          system: {
            user: 'Wife',
            status: 'planning',
            components: { cpu: 'Intel i5' },
            peripherals: [],
          },
        },
      },
      games: {},
      components: {},
    });

    const out = migrateData(input);
    const comp = Object.values(out.components)[0];
    expect(comp.owned).toBe(false);
  });

  it('converts peripherals into Peripheral-typed components alongside nested-components migration', () => {
    const input = asAppData({
      rack: EMPTY_RACK,
      devices: {
        gamer: {
          id: 'gamer',
          name: 'Gamer',
          productName: 'Gamer',
          type: 'system',
          uSize: 4,
          system: {
            user: 'Craig',
            status: 'active',
            components: { cpu: 'Intel i7' },
            peripherals: ['8BitDo Controller', 'Mouse'],
          },
        },
      },
      games: {},
      components: {},
    });

    const out = migrateData(input);
    const peripherals = Object.values(out.components).filter((c) => c.type === 'Peripheral');
    expect(peripherals.map((p) => p.name).sort()).toEqual(['8BitDo Controller', 'Mouse']);
    expect(peripherals.every((p) => p.systemId === 'gamer')).toBe(true);
  });

  it('converts component.systemIds[] into a single systemId', () => {
    const input = asAppData({
      rack: EMPTY_RACK,
      devices: {},
      games: {},
      components: {
        'c-multi': { id: 'c-multi', name: 'Multi', type: 'CPU', priceSek: null, owned: false, systemIds: ['sys-a', 'sys-b'] },
        'c-empty': { id: 'c-empty', name: 'None', type: 'CPU', priceSek: null, owned: false, systemIds: [] },
      },
    });

    const out = migrateData(input);
    expect(out.components['c-multi'].systemId).toBe('sys-a');
    expect(out.components['c-empty'].systemId).toBeNull();
  });

  it('replaces legacy game.requirements with requirementsHtml: null', () => {
    const input = asAppData({
      rack: EMPTY_RACK,
      devices: {},
      games: {
        halo: {
          id: 'halo',
          name: 'Halo',
          coverArt: null,
          resolution: '1440p',
          storageGb: 50,
          systemIds: [],
          // Old schema field — no requirementsHtml present
          requirements: { minimum: { cpu: 'old' }, recommended: null },
        },
      },
      components: {},
    });

    const out = migrateData(input);
    expect(out.games.halo.requirementsHtml).toBeNull();
    expect('requirements' in out.games.halo).toBe(false);
  });

  it('backfills missing steamAppId and requirementsHtml on games', () => {
    const input = asAppData({
      rack: EMPTY_RACK,
      devices: {},
      games: {
        modern: {
          id: 'modern',
          name: 'Modern',
          coverArt: null,
          resolution: '1440p',
          storageGb: 20,
          systemIds: [],
          // Both steamAppId and requirementsHtml are missing keys here.
        },
      },
      components: {},
    });

    const out = migrateData(input);
    expect(out.games.modern.steamAppId).toBeNull();
    expect(out.games.modern.requirementsHtml).toBeNull();
  });

  it('passes current data through unchanged', () => {
    const input = asAppData({
      schemaVersion: 2,
      rack: { totalU: 10 },
      devices: {
        net: { id: 'net', name: 'Net', productName: 'Net', type: 'network', uSize: 1, startU: 4, templateId: null, system: null },
      },
      games: {
        g1: {
          id: 'g1', name: 'G1', coverArt: null, steamAppId: 123, resolution: '1440p',
          storageGb: 40, requirementsHtml: null, systemIds: [],
        },
      },
      components: {
        c1: { id: 'c1', name: 'C1', type: 'CPU', priceSek: 100, owned: true, systemId: null },
      },
      templates: {},
    });

    expect(migrateData(input)).toEqual(input);
  });
});

describe('migrateData, version 1 rack to version 2', () => {
  const dev = (id: string, uSize: number, productName = id) => ({ id, name: id, productName, type: 'utility', uSize, system: null });
  const v1 = (slots: { startU: number; deviceId: string }[], devices: ReturnType<typeof dev>[], totalU = 10) =>
    asAppData({
      rack: { totalU, slots },
      devices: Object.fromEntries(devices.map((d) => [d.id, d])),
      games: {},
      components: {},
    });
  const startUs = (out: AppData) => Object.fromEntries(Object.values(out.devices).map((d) => [d.id, d.startU]));

  it('moves each slot position onto its device and removes slots', () => {
    const out = migrateData(v1([{ startU: 3, deviceId: 'a' }, { startU: 7, deviceId: 'b' }], [dev('a', 2), dev('b', 1)]));
    expect(out.schemaVersion).toBe(2);
    expect(out.rack).toEqual({ totalU: 10 });
    expect(startUs(out)).toEqual({ a: 3, b: 7 });
    expect(out.templates).toEqual({});
  });

  it('keeps the drawing each device had: templateId from the product name, null for generic', () => {
    const out = migrateData(v1(
      [{ startU: 1, deviceId: 'a' }, { startU: 2, deviceId: 'b' }, { startU: 3, deviceId: 'c' }],
      [dev('a', 1, 'Ubiquiti UDM Pro'), dev('b', 1, 'Shelf'), dev('c', 1, 'Mystery box')],
    ));
    expect(out.devices.a.templateId).toBe('ubiquiti-udm');
    expect(out.devices.b.templateId).toBe('shelf');
    expect(out.devices.c.templateId).toBeNull();
  });

  it('drops a slot with no device and places a device with no slot in the first free position', () => {
    const out = migrateData(v1([{ startU: 1, deviceId: 'a' }, { startU: 5, deviceId: 'ghost' }], [dev('a', 2), dev('lost', 2)]));
    expect(startUs(out)).toEqual({ a: 1, lost: 3 });
  });

  it('grows the rack when a device with no slot has no free position', () => {
    const out = migrateData(v1([{ startU: 1, deviceId: 'a' }], [dev('a', 2), dev('lost', 2)], 3));
    expect(startUs(out)).toEqual({ a: 1, lost: 3 });
    expect(out.rack.totalU).toBe(4);
  });

  it('repairs overlapping and out-of-rack positions', () => {
    const out = migrateData(v1([{ startU: 1, deviceId: 'a' }, { startU: 2, deviceId: 'b' }, { startU: 10, deviceId: 'c' }], [dev('a', 2), dev('b', 1), dev('c', 3)]));
    expect(startUs(out)).toEqual({ a: 1, b: 3, c: 10 });
    expect(out.rack.totalU).toBe(12);
  });

  it('keeps a stored device (startU null) in storage on reload', () => {
    const out = migrateData(asAppData({
      schemaVersion: 2,
      rack: { totalU: 4 },
      devices: {
        a: { ...dev('a', 1), startU: 2, templateId: null },
        s: { ...dev('s', 2), startU: null, templateId: null },
      },
      games: {}, components: {}, templates: {},
    }));
    expect(startUs(out)).toEqual({ a: 2, s: null });
    expect(out.rack.totalU).toBe(4);
  });

  it('removes a generated drawing that no device uses and keeps one that a device uses', () => {
    const tpl = (id: string) => ({ id, productName: id, uSize: 1, svg: '<svg/>', createdAt: '' });
    const out = migrateData(asAppData({
      schemaVersion: 2,
      rack: { totalU: 4 },
      devices: { a: { ...dev('a', 1), startU: 1, templateId: 'used' }, s: { ...dev('s', 1), startU: null, templateId: 'stored' } },
      games: {}, components: {}, templates: { used: tpl('used'), stored: tpl('stored'), orphan: tpl('orphan') },
    }));
    expect(Object.keys(out.templates).sort()).toEqual(['stored', 'used']);
  });

  it('keeps the most recent of two drawings in use for one product and moves every device to it', () => {
    const tpl = (id: string, createdAt: string, productName = 'UDM Pro') => ({ id, productName, uSize: 1, svg: '<svg/>', createdAt });
    const out = migrateData(asAppData({
      schemaVersion: 2,
      rack: { totalU: 4 },
      devices: { a: { ...dev('a', 1), startU: 1, templateId: 'old' }, b: { ...dev('b', 1), startU: 2, templateId: 'new' }, c: { ...dev('c', 1), startU: 3, templateId: 'other' } },
      games: {}, components: {},
      templates: { old: tpl('old', '2026-01-01T00:00:00Z'), new: tpl('new', '2026-02-01T00:00:00Z', ' udm pro '), other: tpl('other', '2026-01-15T00:00:00Z', 'Switch') },
    }));
    expect(Object.keys(out.templates).sort()).toEqual(['new', 'other']);
    expect([out.devices.a.templateId, out.devices.b.templateId, out.devices.c.templateId]).toEqual(['new', 'new', 'other']);
  });

  it('turns the two fixed mount drawings into the KVM mount with its choices', () => {
    const d = (id: string, startU: number, templateId: string) => ({ id, name: id, productName: id, type: 'utility' as const, uSize: 2, startU, templateId, system: null });
    const out = migrateData({ schemaVersion: 2, rack: { totalU: 10 }, devices: { a: d('a', 1, 'jetkvm-mount'), b: d('b', 3, 'unifi-kvm-mount') }, games: {}, components: {}, templates: {} });
    expect(out.devices.a).toMatchObject({ templateId: 'kvm-mount', mount: { bay: 'nuc', kvm: 'jetkvm' } });
    expect(out.devices.b).toMatchObject({ templateId: 'kvm-mount', mount: { bay: 'nuc', kvm: 'unifi' } });
  });

  it('migrates the seed file to a valid rack', async () => {
    const { isValidLayout } = await import('../lib/rack-layout');
    const { seedData } = await import('./persistence');
    const out = seedData();
    expect(Object.keys(out.devices).length).toBeGreaterThan(0);
    expect(isValidLayout(Object.values(out.devices) as { id: string; startU: number; uSize: number }[], out.rack.totalU)).toBe(true);
  });
});
