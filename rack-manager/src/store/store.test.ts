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
    startU: 1,
    templateId: null,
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
    rack: { totalU: 10 },
    devices: {},
    games: {},
    components: {},
    templates: {},
    selectedDeviceId: null,
    selectedGameId: null,
    selectedComponentId: null,
  });
});

describe('rack device actions', () => {
  const startUs = () => Object.fromEntries(Object.values(useStore.getState().devices).map((d) => [d.id, d.startU]));

  it('addDevice inserts the device at its startU and refuses an occupied position', () => {
    useStore.getState().addDevice(device('a', 2, { startU: 5 }));
    useStore.getState().addDevice(device('b', 1, { startU: 1 }));
    useStore.getState().addDevice(device('clash', 2, { startU: 6 }));
    useStore.getState().addDevice(device('outside', 2, { startU: 10 }));

    expect(startUs()).toEqual({ a: 5, b: 1 });
  });

  it('updateDevice merges updates and no-ops on unknown id', () => {
    useStore.getState().addDevice(device('a', 1));

    useStore.getState().updateDevice('a', { name: 'renamed', uSize: 3 });
    expect(useStore.getState().devices.a.name).toBe('renamed');
    expect(useStore.getState().devices.a.uSize).toBe(3);

    const before = useStore.getState().devices;
    useStore.getState().updateDevice('nonexistent', { name: 'nope' });
    expect(useStore.getState().devices).toBe(before);
  });

  it('updateDevice refuses a size that does not fit at the device position', () => {
    useStore.setState({ devices: { a: device('a', 1, { startU: 1 }), b: device('b', 1, { startU: 2 }) } });
    useStore.getState().updateDevice('a', { uSize: 2 });
    expect(useStore.getState().devices.a.uSize).toBe(1);
    useStore.getState().updateDevice('b', { uSize: 10 });
    expect(useStore.getState().devices.b.uSize).toBe(1);
  });

  it('updateDevice drops a generated template drawn for another U size, and the unused template', () => {
    const tpl = { id: 'generated-1', productName: 'x', uSize: 1, svg: '<svg/>', createdAt: '' };
    useStore.setState({ devices: { a: device('a', 1, { templateId: tpl.id }) }, templates: { [tpl.id]: tpl } });
    useStore.getState().updateDevice('a', { uSize: 2 });
    expect(useStore.getState().devices.a.templateId).toBeNull();
    expect(useStore.getState().templates).toEqual({});
  });

  it('saveTemplate replaces an older drawing of the same product and moves its devices to the new one', () => {
    const tpl = (id: string, productName: string) => ({ id, productName, uSize: 1, svg: '<svg/>', createdAt: '' });
    useStore.setState({
      devices: { a: device('a', 1, { templateId: 'old' }), b: device('b', 1, { templateId: 'other', startU: 2 }) },
      templates: { old: tpl('old', 'UDM Pro'), other: tpl('other', 'Switch') },
    });
    useStore.getState().saveTemplate(tpl('new', 'udm pro'));
    const state = useStore.getState();
    expect(Object.keys(state.templates).sort()).toEqual(['new', 'other']);
    expect(state.devices.a.templateId).toBe('new');
    expect(state.devices.b.templateId).toBe('other');
  });

  it('removeDevice clears component.systemId refs, game.systemIds refs and its unused generated template', () => {
    const tpl = { id: 'generated-1', productName: 'x', uSize: 2, svg: '<svg/>', createdAt: '' };
    useStore.setState({
      devices: { 'sys-a': device('sys-a', 2, { templateId: tpl.id }) },
      templates: { [tpl.id]: tpl },
      games: { g1: game('g1', ['sys-a', 'sys-b']) },
      components: {
        c1: component('c1', 'sys-a'),
        c2: component('c2', 'sys-b'),
      },
    });

    useStore.getState().removeDevice('sys-a');

    const state = useStore.getState();
    expect(state.devices['sys-a']).toBeUndefined();
    expect(state.templates).toEqual({});
    expect(state.components.c1.systemId).toBeNull();
    expect(state.components.c2.systemId).toBe('sys-b');
    expect(state.games.g1.systemIds).toEqual(['sys-b']);
  });

  it('compactRack packs devices toward U1 while preserving order', () => {
    useStore.setState({
      rack: { totalU: 20 },
      devices: {
        a: device('a', 2, { startU: 3 }),
        b: device('b', 1, { startU: 10 }),
        c: device('c', 3, { startU: 15 }),
      },
    });

    useStore.getState().compactRack();

    expect(startUs()).toEqual({ a: 1, b: 3, c: 4 });
  });

  it('setLayout commits positions and refuses an invalid layout', () => {
    useStore.setState({ devices: { a: device('a', 2, { startU: 1 }), b: device('b', 1, { startU: 5 }) } });

    useStore.getState().setLayout([{ id: 'b', startU: 8, uSize: 1 }]);
    expect(startUs()).toEqual({ a: 1, b: 8 });

    useStore.getState().setLayout([{ id: 'b', startU: 2, uSize: 1 }]); // overlaps a
    useStore.getState().setLayout([{ id: 'b', startU: 11, uSize: 1 }]); // outside the rack
    expect(startUs()).toEqual({ a: 1, b: 8 });
  });

  it('a device moves to storage and back, keeping its components and game assignments', () => {
    useStore.setState({
      devices: { a: device('a', 2, { startU: 1 }), b: device('b', 2, { startU: 3 }) },
      games: { g1: game('g1', ['a']) },
      components: { c1: component('c1', 'a') },
    });

    useStore.getState().updateDevice('a', { startU: null });
    let state = useStore.getState();
    expect(state.devices.a.startU).toBeNull();
    expect(state.components.c1.systemId).toBe('a');
    expect(state.games.g1.systemIds).toEqual(['a']);

    // Its old position is free for others, and a stored device takes no rack space.
    useStore.getState().setLayout([{ id: 'b', startU: 9, uSize: 2 }]); // the bottom two rows of 10
    useStore.getState().setTotalU(2);
    expect(useStore.getState().rack.totalU).toBe(2);

    useStore.getState().updateDevice('a', { startU: 1 }); // occupied by b now
    expect(useStore.getState().devices.a.startU).toBeNull();
    useStore.getState().setTotalU(4);
    useStore.getState().updateDevice('a', { startU: 1 });
    state = useStore.getState();
    expect(startUs()).toEqual({ a: 1, b: 3 });
  });

  it('a stored device can be resized, added and compacted around', () => {
    useStore.getState().addDevice(device('s', 3, { startU: null }));
    useStore.getState().updateDevice('s', { uSize: 40 });
    useStore.getState().addDevice(device('a', 1, { startU: 5 }));
    useStore.getState().compactRack();
    expect(startUs()).toEqual({ s: null, a: 1 });
    expect(useStore.getState().devices.s.uSize).toBe(40);
  });

  it('setTotalU resizes at the top: devices keep their printed U, and one that no longer fits is stored', () => {
    // In a 10U rack: a on row 6 is printed U5, c on rows 1-2 is printed U9-U10.
    useStore.setState({ devices: { a: device('a', 1, { startU: 6 }), c: device('c', 2, { startU: 1 }) } });
    useStore.getState().setTotalU(5);
    expect(useStore.getState().rack.totalU).toBe(5);
    expect(startUs()).toEqual({ a: 1, c: null }); // a is still U5; U9-U10 no longer exist
    useStore.getState().setTotalU(8);
    expect(startUs()).toEqual({ a: 4, c: null }); // a is still U5
    useStore.getState().setTotalU(0);
    expect(useStore.getState().rack.totalU).toBe(8);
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

describe('syncSteamLibrary', () => {
  const realFetch = globalThis.fetch;
  const respond = (status: number, body: unknown) => {
    globalThis.fetch = (async () => ({ ok: status === 200, status, json: async () => body })) as unknown as typeof fetch;
  };

  it('adds unseen games, links a hand-added game by name, and never duplicates or removes', async () => {
    useStore.setState({
      games: {
        have: { ...game('have'), steamAppId: 10 },
        manual: { ...game('manual'), name: 'Half-Life 2' },
        other: game('not-on-steam'),
      },
    });
    respond(200, { games: [{ appId: 10, name: 'Ten' }, { appId: 220, name: 'half-life 2 ' }, { appId: 30, name: 'Thirty' }] });
    try {
      expect(await useStore.getState().syncSteamLibrary('76561197960287930')).toEqual({ added: 1, owned: 3 });
      expect(await useStore.getState().syncSteamLibrary('76561197960287930')).toEqual({ added: 0, owned: 3 });
    } finally {
      globalThis.fetch = realFetch;
    }
    const { games } = useStore.getState();
    expect(Object.keys(games).sort()).toEqual(['have', 'manual', 'other', 'steam-30']);
    expect(games.manual.steamAppId).toBe(220);
    expect(games['steam-30']).toMatchObject({ name: 'Thirty', steamAppId: 30, systemIds: [] });
  });

  it('throws the server message and changes nothing on failure', async () => {
    respond(501, { error: 'STEAM_API_KEY is not set on the server' });
    try {
      await expect(useStore.getState().syncSteamLibrary('1')).rejects.toThrow('STEAM_API_KEY');
    } finally {
      globalThis.fetch = realFetch;
    }
    expect(useStore.getState().games).toEqual({});
  });
});

describe('component actions', () => {
  it('removeComponentType deletes every part of that type and no other', () => {
    const add = useStore.getState().addComponent;
    add({ ...component('a'), type: 'Mini PC' });
    add({ ...component('b'), type: 'mini pc' });
    add({ ...component('c'), type: 'Fan' });
    useStore.getState().removeComponentType('Mini PC');
    expect(Object.keys(useStore.getState().components)).toEqual(['c']);
  });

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
      rack: { totalU: 8 },
      devices: { a: device('a', 2) },
      games: { g: game('g') },
      components: { c: component('c') },
    });

    const json = useStore.getState().exportData();

    // Clear state, then re-import.
    useStore.setState({ rack: { totalU: 1 }, devices: {}, games: {}, components: {} });
    useStore.getState().importData(json);

    const restored = useStore.getState();
    expect(restored.rack.totalU).toBe(8);
    expect(restored.devices.a.uSize).toBe(2);
    expect(restored.games.g).toBeDefined();
    expect(restored.components.c).toBeDefined();
  });

  it('importData silently rejects malformed JSON', () => {
    useStore.setState({
      rack: { totalU: 5 },
      devices: { keep: device('keep', 1) },
      games: {},
      components: {},
    });

    useStore.getState().importData('{ not valid json');

    // State is unchanged.
    expect(useStore.getState().devices.keep).toBeDefined();
    expect(useStore.getState().rack.totalU).toBe(5);
  });

  it('syncFromServer keeps the same objects when the server data is unchanged, and replaces them when it differs', async () => {
    useStore.setState({ devices: { a: device('a', 1) } });
    const before = useStore.getState().devices;
    const realFetch = globalThis.fetch;
    const serve = (json: string) => { globalThis.fetch = (async () => ({ ok: true, status: 200, json: async () => JSON.parse(json) })) as unknown as typeof fetch; };
    try {
      serve(useStore.getState().exportData());
      await useStore.getState().syncFromServer();
      expect(useStore.getState().devices).toBe(before);

      serve(useStore.getState().exportData().replace('"name": "a"', '"name": "renamed"'));
      await useStore.getState().syncFromServer();
      expect(useStore.getState().devices.a.name).toBe('renamed');
    } finally {
      globalThis.fetch = realFetch;
    }
  });
});
