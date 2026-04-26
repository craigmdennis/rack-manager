import './test-setup';
import { describe, it, expect, beforeEach } from 'vitest';
import { useStore } from './store';
import type { Device, Game, Component } from '../types';

function device(id: string, uSize: number, overrides: Partial<Device> = {}): Device {
  return {
    id,
    name: id,
    productName: id,
    type: 'system',
    uSize,
    system: null,
    ...overrides,
  };
}

function game(id: string, systemIds: string[] = []): Game {
  return {
    id,
    name: id,
    coverArt: null,
    steamAppId: null,
    resolution: '1440p',
    storageGb: null,
    requirementsHtml: null,
    systemIds,
  };
}

function component(id: string, systemId: string | null = null): Component {
  return { id, name: id, type: 'CPU', priceSek: null, owned: false, systemId, imageUrl: null };
}

beforeEach(() => {
  useStore.setState({
    rack: { totalU: 10, slots: [] },
    devices: {},
    games: {},
    components: {},
    selectedDeviceId: null,
    selectedGameId: null,
    selectedComponentId: null,
  });
});

describe('rack device actions', () => {
  it('addDevice inserts the device and keeps slots sorted by startU', () => {
    useStore.getState().addDevice(device('a', 2), 5);
    useStore.getState().addDevice(device('b', 1), 1);

    const { rack, devices } = useStore.getState();
    expect(Object.keys(devices).sort()).toEqual(['a', 'b']);
    expect(rack.slots.map((s) => s.deviceId)).toEqual(['b', 'a']);
  });

  it('updateDevice merges updates and no-ops on unknown id', () => {
    useStore.getState().addDevice(device('a', 1), 1);

    useStore.getState().updateDevice('a', { name: 'renamed', uSize: 3 });
    expect(useStore.getState().devices.a.name).toBe('renamed');
    expect(useStore.getState().devices.a.uSize).toBe(3);

    const before = useStore.getState().devices;
    useStore.getState().updateDevice('nonexistent', { name: 'nope' });
    expect(useStore.getState().devices).toBe(before);
  });

  it('removeDevice clears slots, component.systemId refs, and game.systemIds refs', () => {
    useStore.setState({
      rack: { totalU: 10, slots: [{ startU: 1, deviceId: 'sys-a' }] },
      devices: { 'sys-a': device('sys-a', 2) },
      games: { g1: game('g1', ['sys-a', 'sys-b']) },
      components: {
        c1: component('c1', 'sys-a'),
        c2: component('c2', 'sys-b'),
      },
    });

    useStore.getState().removeDevice('sys-a');

    const state = useStore.getState();
    expect(state.devices['sys-a']).toBeUndefined();
    expect(state.rack.slots).toHaveLength(0);
    expect(state.components.c1.systemId).toBeNull();
    expect(state.components.c2.systemId).toBe('sys-b');
    expect(state.games.g1.systemIds).toEqual(['sys-b']);
  });

  it('compactRack packs devices toward U1 while preserving order', () => {
    useStore.setState({
      rack: {
        totalU: 20,
        slots: [
          { startU: 3, deviceId: 'a' },
          { startU: 10, deviceId: 'b' },
          { startU: 15, deviceId: 'c' },
        ],
      },
      devices: {
        a: device('a', 2),
        b: device('b', 1),
        c: device('c', 3),
      },
    });

    useStore.getState().compactRack();

    expect(useStore.getState().rack.slots).toEqual([
      { startU: 1, deviceId: 'a' },
      { startU: 3, deviceId: 'b' },
      { startU: 4, deviceId: 'c' },
    ]);
  });

  it('moveDevice returns true and updates slots on a valid move', () => {
    useStore.setState({
      rack: {
        totalU: 10,
        slots: [
          { startU: 1, deviceId: 'a' },
          { startU: 5, deviceId: 'b' },
        ],
      },
      devices: { a: device('a', 2), b: device('b', 1) },
    });

    const ok = useStore.getState().moveDevice('b', 8, 'down');
    expect(ok).toBe(true);
    const slotB = useStore.getState().rack.slots.find((s) => s.deviceId === 'b');
    expect(slotB?.startU).toBe(8);
  });

  it('moveDevice returns false and leaves rack unchanged on an invalid move', () => {
    useStore.setState({
      rack: {
        totalU: 5,
        slots: [{ startU: 1, deviceId: 'big' }],
      },
      devices: { big: device('big', 3) },
    });

    const before = useStore.getState().rack.slots;
    const ok = useStore.getState().moveDevice('big', 10, 'down');

    expect(ok).toBe(false);
    expect(useStore.getState().rack.slots).toBe(before);
  });
});

describe('game actions', () => {
  it('addGame and removeGame add/drop by id', () => {
    useStore.getState().addGame(game('halo'));
    expect(useStore.getState().games.halo).toBeDefined();

    useStore.getState().removeGame('halo');
    expect(useStore.getState().games.halo).toBeUndefined();
  });

  it('updateGame merges updates and no-ops on unknown id', () => {
    useStore.getState().addGame(game('halo'));
    useStore.getState().updateGame('halo', { storageGb: 80 });
    expect(useStore.getState().games.halo.storageGb).toBe(80);

    const before = useStore.getState().games;
    useStore.getState().updateGame('ghost', { storageGb: 1 });
    expect(useStore.getState().games).toBe(before);
  });

  it('assignGame adds systemId once; unassignGame removes it', () => {
    useStore.getState().addGame(game('halo'));

    useStore.getState().assignGame('halo', 'sys-a');
    useStore.getState().assignGame('halo', 'sys-a'); // duplicate is a no-op
    expect(useStore.getState().games.halo.systemIds).toEqual(['sys-a']);

    useStore.getState().assignGame('halo', 'sys-b');
    expect(useStore.getState().games.halo.systemIds).toEqual(['sys-a', 'sys-b']);

    useStore.getState().unassignGame('halo', 'sys-a');
    expect(useStore.getState().games.halo.systemIds).toEqual(['sys-b']);
  });
});

describe('component actions', () => {
  it('addComponent / updateComponent / removeComponent', () => {
    useStore.getState().addComponent(component('c1'));
    expect(useStore.getState().components.c1).toBeDefined();

    useStore.getState().updateComponent('c1', { owned: true, priceSek: 99 });
    expect(useStore.getState().components.c1.owned).toBe(true);
    expect(useStore.getState().components.c1.priceSek).toBe(99);

    useStore.getState().removeComponent('c1');
    expect(useStore.getState().components.c1).toBeUndefined();
  });

  it('duplicateComponent creates a new id, appends "(copy)", and clears systemId', () => {
    useStore.getState().addComponent({ ...component('c1', 'sys-a'), name: 'GTX 1080', priceSek: 500 });

    const newId = useStore.getState().duplicateComponent('c1');
    expect(newId).toBeTruthy();
    const clone = useStore.getState().components[newId!];
    expect(clone.name).toBe('GTX 1080 (copy)');
    expect(clone.priceSek).toBe(500);
    expect(clone.systemId).toBeNull();
    expect(clone.id).not.toBe('c1');
  });

  it('duplicateComponent returns null when the source id is missing', () => {
    expect(useStore.getState().duplicateComponent('ghost')).toBeNull();
  });

  it('moveComponent reassigns systemId (including null for unassigned)', () => {
    useStore.getState().addComponent(component('c1', 'sys-a'));

    useStore.getState().moveComponent('c1', 'sys-b');
    expect(useStore.getState().components.c1.systemId).toBe('sys-b');

    useStore.getState().moveComponent('c1', null);
    expect(useStore.getState().components.c1.systemId).toBeNull();
  });
});

describe('import / export', () => {
  it('exportData produces JSON that importData can restore into the store', () => {
    useStore.setState({
      rack: { totalU: 8, slots: [{ startU: 1, deviceId: 'a' }] },
      devices: { a: device('a', 2) },
      games: { g: game('g') },
      components: { c: component('c') },
    });

    const json = useStore.getState().exportData();

    // Clear state, then re-import.
    useStore.setState({ rack: { totalU: 1, slots: [] }, devices: {}, games: {}, components: {} });
    useStore.getState().importData(json);

    const restored = useStore.getState();
    expect(restored.rack.totalU).toBe(8);
    expect(restored.devices.a.uSize).toBe(2);
    expect(restored.games.g).toBeDefined();
    expect(restored.components.c).toBeDefined();
  });

  it('importData silently rejects malformed JSON', () => {
    useStore.setState({
      rack: { totalU: 5, slots: [] },
      devices: { keep: device('keep', 1) },
      games: {},
      components: {},
    });

    useStore.getState().importData('{ not valid json');

    // State is unchanged.
    expect(useStore.getState().devices.keep).toBeDefined();
    expect(useStore.getState().rack.totalU).toBe(5);
  });
});
