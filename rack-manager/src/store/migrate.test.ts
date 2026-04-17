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

  it('passes already-migrated data through unchanged', () => {
    const input = asAppData({
      schemaVersion: 1,
      rack: EMPTY_RACK,
      devices: {
        net: { id: 'net', name: 'Net', productName: 'Net', type: 'network', uSize: 1, system: null },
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
    });

    const out = migrateData(input);
    expect(out).toEqual(input);
  });
});
