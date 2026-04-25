import { create } from 'zustand';
import type { AppData, Device, Game, Component, SystemStatus } from '../types';
import { CURRENT_SCHEMA_VERSION } from '../types';
import { computePreview } from '../lib/rack-preview';
import initialData from '../data/initial-data.json';

const STORAGE_KEY = 'rack-manager-data';

const COMPONENT_TYPE_LABELS: Record<string, string> = {
  cpu: 'CPU', gpu: 'GPU', motherboard: 'Motherboard',
  ram: 'RAM', psu: 'PSU', cooler: 'Cooler', storage: 'Storage',
};

export function migrateData(data: AppData): AppData {
  if (data.schemaVersion === CURRENT_SCHEMA_VERSION) return data;
  if (data.components && typeof data.components === 'object') {
    let needsMigration = false;
    for (const device of Object.values(data.devices)) {
      const sys = device.system as Record<string, unknown> | null;
      if (sys && sys.components && typeof sys.components === 'object' && !Array.isArray(sys.components)) {
        const comps = sys.components as Record<string, unknown>;
        const firstValue = Object.values(comps)[0];
        if (firstValue === null || typeof firstValue === 'string') {
          needsMigration = true;
          break;
        }
      }
    }
    if (!needsMigration) {
      // Second migration pass: convert any remaining systemIds arrays to systemId
      const components = { ...(data.components || {}) };
      let hasSystemIdsToConvert = false;
      for (const comp of Object.values(components)) {
        const c = comp as unknown as Record<string, unknown>;
        if (Array.isArray(c.systemIds)) {
          hasSystemIdsToConvert = true;
          break;
        }
      }
      // Third migration pass: normalise games with legacy `requirements` or
      // missing canonical steamAppId / requirementsHtml keys.
      let gamesNeedMigration = false;
      for (const g of Object.values(data.games || {})) {
        const o = g as unknown as Record<string, unknown>;
        if ('requirements' in o || !('steamAppId' in o) || !('requirementsHtml' in o)) {
          gamesNeedMigration = true;
          break;
        }
      }
      if (!hasSystemIdsToConvert && !gamesNeedMigration) {
        return { ...data, schemaVersion: CURRENT_SCHEMA_VERSION };
      }
    }
  }

  const components: Record<string, Component> = { ...(data.components || {}) };
  const devices: Record<string, Device> = {};

  for (const [deviceId, device] of Object.entries(data.devices)) {
    const sys = device.system as Record<string, unknown> | null;
    if (sys && sys.components && typeof sys.components === 'object' && !Array.isArray(sys.components)) {
      const oldComponents = sys.components as Record<string, string | null>;
      for (const [key, value] of Object.entries(oldComponents)) {
        if (value) {
          const compId = `comp-${deviceId}-${key}`;
          components[compId] = {
            id: compId,
            name: value,
            type: COMPONENT_TYPE_LABELS[key] || key,
            priceSek: null,
            owned: (sys.status as string) === 'active',
            systemId: deviceId,
            imageUrl: null,
          };
        }
      }
      // Migrate peripherals to components
      const peripherals = (sys.peripherals as string[]) || [];
      for (let i = 0; i < peripherals.length; i++) {
        const pId = `comp-${deviceId}-peripheral-${i}`;
        components[pId] = {
          id: pId,
          name: peripherals[i],
          type: 'Peripheral',
          priceSek: null,
          owned: (sys.status as string) === 'active',
          systemId: deviceId,
          imageUrl: null,
        };
      }
      devices[deviceId] = {
        ...device,
        system: {
          user: (sys.user as string) || '',
          status: (sys.status as SystemStatus) || 'planning',
        },
      };
    } else {
      // Migrate peripherals from devices that didn't need component migration
      const sys2 = device.system as Record<string, unknown> | null;
      if (sys2 && Array.isArray(sys2.peripherals) && (sys2.peripherals as string[]).length > 0) {
        const peripherals = sys2.peripherals as string[];
        for (let i = 0; i < peripherals.length; i++) {
          const pId = `comp-${deviceId}-peripheral-${i}`;
          if (!components[pId]) {
            components[pId] = {
              id: pId,
              name: peripherals[i],
              type: 'Peripheral',
              priceSek: null,
              owned: (sys2.status as string) === 'active',
              systemId: deviceId,
              imageUrl: null,
            };
          }
        }
        devices[deviceId] = {
          ...device,
          system: {
            user: (sys2.user as string) || '',
            status: (sys2.status as SystemStatus) || 'planning',
          },
        };
      } else {
        devices[deviceId] = device;
      }
    }
  }

  // Second migration pass: convert any remaining systemIds arrays to systemId
  const migratedComponents: Record<string, Component> = {};
  for (const [id, comp] of Object.entries(components)) {
    const c = comp as unknown as Record<string, unknown>;
    if (Array.isArray(c.systemIds)) {
      migratedComponents[id] = {
        ...comp,
        systemId: c.systemIds.length > 0 ? (c.systemIds[0] as string) : null,
      };
    } else {
      migratedComponents[id] = comp;
    }
  }

  // Migrate games: convert old structured requirements to new requirementsHtml format
  const migratedGames: Record<string, Game> = {};
  for (const [id, game] of Object.entries(data.games)) {
    const g = game as unknown as Record<string, unknown>;
    if ('requirements' in g && !('requirementsHtml' in g)) {
      const { requirements: _, ...rest } = g;
      migratedGames[id] = {
        ...rest,
        steamAppId: (g.steamAppId as number) ?? null,
        requirementsHtml: null,
      } as Game;
    } else {
      migratedGames[id] = {
        ...game,
        steamAppId: game.steamAppId ?? null,
        requirementsHtml: game.requirementsHtml ?? null,
      };
    }
  }

  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    rack: data.rack,
    devices,
    games: migratedGames,
    components: migratedComponents,
  };
}

function loadData(): AppData {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored) {
    try {
      const data = migrateData(JSON.parse(stored) as AppData);
      // Cache migrated data locally so migrations don't re-run on every reload.
      // We deliberately do NOT POST to the server here — that would race with
      // the server-fetch on startup and could overwrite authoritative data
      // with stale or seed values when localStorage is empty for this origin.
      saveLocal(data);
      return data;
    } catch {
      // Fall through to initial data
    }
  }
  // First boot for this origin: use the in-memory seed but do NOT persist it
  // anywhere. The async server fetch will replace this if real data exists.
  return migrateData(initialData as unknown as AppData);
}

function saveLocal(data: AppData) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

function saveData(data: AppData, opts: { force?: boolean } = {}) {
  saveLocal(data);
  // Fire-and-forget save to server for cross-device sync
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (opts.force) headers['X-Force-Overwrite'] = 'true';
  fetch('/api/data', {
    method: 'POST',
    headers,
    body: JSON.stringify(data),
  }).catch(() => {
    // Server not available — localStorage still works as fallback
  });
}

// Load from server, falling back to localStorage/initial data
async function loadFromServer(): Promise<AppData | null> {
  try {
    const res = await fetch('/api/data');
    if (res.ok) {
      const data = migrateData(await res.json() as AppData);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      return data;
    }
  } catch {
    // Server not available
  }
  return null;
}

interface AppStore extends AppData {
  selectedDeviceId: string | null;
  selectedGameId: string | null;
  selectedComponentId: string | null;
  activeTab: 'system' | 'games' | 'components';
  theme: 'light' | 'dark';
  placeholderRenames: Record<string, string>;
  creatingDevice: boolean;
  creatingGame: boolean;
  creatingComponent: boolean;
  creatingAtU: number | null;
  creatingComponentSystemId: string | null;
  creatingComponentType: string | null;

  selectDevice: (id: string | null) => void;
  selectGame: (id: string | null) => void;
  selectComponent: (id: string | null) => void;
  setActiveTab: (tab: 'system' | 'games' | 'components') => void;
  toggleTheme: () => void;

  // Rack
  setTotalU: (totalU: number) => void;
  addDevice: (device: Device, startU: number) => void;
  removeDevice: (id: string) => void;
  updateDevice: (id: string, updates: Partial<Device>) => void;
  compactRack: () => void;
  moveDevice: (deviceId: string, targetStartU: number, pushDirection: 'up' | 'down') => boolean;
  // Creating
  startCreatingDevice: (atU?: number) => void;
  startCreatingGame: () => void;
  startCreatingComponent: (systemId?: string, type?: string) => void;
  stopCreating: () => void;

  // Games
  addGame: (game: Game) => void;
  updateGame: (id: string, updates: Partial<Game>) => void;
  removeGame: (id: string) => void;
  assignGame: (gameId: string, systemId: string) => void;
  unassignGame: (gameId: string, systemId: string) => void;

  // Components
  addComponent: (component: Component) => void;
  updateComponent: (id: string, updates: Partial<Component>) => void;
  removeComponent: (id: string) => void;
  duplicateComponent: (id: string) => string | null;
  moveComponent: (componentId: string, systemId: string | null) => void;
  renameComponentType: (oldType: string, newType: string) => void;

  // Data management
  exportData: () => string;
  importData: (json: string) => void;
  resetData: () => void;
  syncFromServer: () => Promise<void>;
  backfillSteamRequirements: () => Promise<void>;
}

export const useStore = create<AppStore>((set, get) => {
  const initial = loadData();

  // Hydrate from server on startup, then backfill Steam requirements
  loadFromServer().then((serverData) => {
    if (serverData) {
      set({ ...serverData });
    }
  }).then(() => {
    get().backfillSteamRequirements();
  });

  return {
    ...initial,
    selectedDeviceId: null,
    selectedGameId: null,
    selectedComponentId: null,
    activeTab: 'system',
    theme: (localStorage.getItem('rack-manager-theme') as 'light' | 'dark') || 'light',
    placeholderRenames: (() => {
      try {
        return JSON.parse(localStorage.getItem('rack-manager-placeholder-renames') || '{}') as Record<string, string>;
      } catch {
        return {};
      }
    })(),
    creatingDevice: false,
    creatingGame: false,
    creatingComponent: false,
    creatingAtU: null,
    creatingComponentSystemId: null,
    creatingComponentType: null,

    selectDevice: (id) => set({ selectedDeviceId: id, activeTab: 'system' }),
    selectGame: (id) => set({ selectedGameId: id }),
    selectComponent: (id) => set({ selectedComponentId: id }),

    setActiveTab: (tab) => set({ activeTab: tab }),

    toggleTheme: () => {
      set((state) => {
        const next = state.theme === 'light' ? 'dark' : 'light';
        localStorage.setItem('rack-manager-theme', next);
        return { theme: next };
      });
    },

    setTotalU: (totalU) => {
      set((state) => {
        const next = { ...state, rack: { ...state.rack, totalU } };
        saveData({ rack: next.rack, devices: next.devices, games: next.games, components: next.components });
        return next;
      });
    },

    addDevice: (device, startU) => {
      set((state) => {
        const devices = { ...state.devices, [device.id]: device };
        const slots = [...state.rack.slots, { startU, deviceId: device.id }].sort(
          (a, b) => a.startU - b.startU
        );
        const next = { ...state, devices, rack: { ...state.rack, slots } };
        saveData({ rack: next.rack, devices: next.devices, games: next.games, components: next.components });
        return next;
      });
    },

    compactRack: () => {
      set((state) => {
        const sorted = [...state.rack.slots].sort((a, b) => a.startU - b.startU);
        let nextU = 1;
        const slots = sorted.map((slot) => {
          const dev = state.devices[slot.deviceId];
          const startU = nextU;
          nextU += dev ? dev.uSize : 1;
          return { ...slot, startU };
        });
        const next = { ...state, rack: { ...state.rack, slots } };
        saveData({ rack: next.rack, devices: next.devices, games: next.games, components: next.components });
        return next;
      });
    },

    moveDevice: (deviceId, targetStartU, pushDirection) => {
      const { rack, devices } = get();
      const newSlots = computePreview(rack.slots, devices, rack.totalU, deviceId, targetStartU, pushDirection);
      if (!newSlots) return false;
      set((state) => {
        const next = { ...state, rack: { ...state.rack, slots: newSlots } };
        saveData({ rack: next.rack, devices: next.devices, games: next.games, components: next.components });
        return next;
      });
      return true;
    },

    removeDevice: (id) => {
      set((state) => {
        const { [id]: _, ...devices } = state.devices;
        const slots = state.rack.slots.filter((s) => s.deviceId !== id);
        const games = { ...state.games };
        for (const [gid, game] of Object.entries(games)) {
          if (game.systemIds.includes(id)) {
            games[gid] = { ...game, systemIds: game.systemIds.filter((s) => s !== id) };
          }
        }
        const components = { ...state.components };
        for (const [cid, comp] of Object.entries(components)) {
          if (comp.systemId === id) {
            components[cid] = { ...comp, systemId: null };
          }
        }
        const next = {
          ...state,
          devices,
          games,
          components,
          rack: { ...state.rack, slots },
          selectedDeviceId: state.selectedDeviceId === id ? null : state.selectedDeviceId,
        };
        saveData({ rack: next.rack, devices: next.devices, games: next.games, components: next.components });
        return next;
      });
    },

    updateDevice: (id, updates) => {
      set((state) => {
        const device = state.devices[id];
        if (!device) return state;
        const devices = { ...state.devices, [id]: { ...device, ...updates } };
        const next = { ...state, devices };
        saveData({ rack: next.rack, devices: next.devices, games: next.games, components: next.components });
        return next;
      });
    },


    startCreatingDevice: (atU?: number) => set({
      creatingDevice: true,
      creatingAtU: atU ?? null,
      creatingGame: false,
      creatingComponent: false,
      selectedDeviceId: null,
      selectedGameId: null,
      selectedComponentId: null,
    }),

    startCreatingGame: () => set({
      creatingGame: true,
      creatingDevice: false,
      creatingComponent: false,
      creatingAtU: null,
      selectedDeviceId: null,
      selectedGameId: null,
      selectedComponentId: null,
    }),

    startCreatingComponent: (systemId?: string, type?: string) => set({
      creatingComponent: true,
      creatingDevice: false,
      creatingGame: false,
      creatingAtU: null,
      creatingComponentSystemId: systemId ?? null,
      creatingComponentType: type ?? null,
      selectedDeviceId: null,
      selectedGameId: null,
      selectedComponentId: null,
    }),

    stopCreating: () => set({ creatingDevice: false, creatingGame: false, creatingComponent: false, creatingAtU: null, creatingComponentSystemId: null, creatingComponentType: null }),

    addGame: (game) => {
      set((state) => {
        const games = { ...state.games, [game.id]: game };
        const next = { ...state, games };
        saveData({ rack: next.rack, devices: next.devices, games: next.games, components: next.components });
        return next;
      });
    },

    updateGame: (id, updates) => {
      set((state) => {
        const game = state.games[id];
        if (!game) return state;
        const games = { ...state.games, [id]: { ...game, ...updates } };
        const next = { ...state, games };
        saveData({ rack: next.rack, devices: next.devices, games: next.games, components: next.components });
        return next;
      });
    },

    removeGame: (id) => {
      set((state) => {
        const { [id]: _, ...games } = state.games;
        const next = { ...state, games };
        saveData({ rack: next.rack, devices: next.devices, games: next.games, components: next.components });
        return next;
      });
    },

    assignGame: (gameId, systemId) => {
      set((state) => {
        const game = state.games[gameId];
        if (!game || game.systemIds.includes(systemId)) return state;
        const games = {
          ...state.games,
          [gameId]: { ...game, systemIds: [...game.systemIds, systemId] },
        };
        const next = { ...state, games };
        saveData({ rack: next.rack, devices: next.devices, games: next.games, components: next.components });
        return next;
      });
    },

    unassignGame: (gameId, systemId) => {
      set((state) => {
        const game = state.games[gameId];
        if (!game) return state;
        const games = {
          ...state.games,
          [gameId]: { ...game, systemIds: game.systemIds.filter((s) => s !== systemId) },
        };
        const next = { ...state, games };
        saveData({ rack: next.rack, devices: next.devices, games: next.games, components: next.components });
        return next;
      });
    },

    addComponent: (component) => {
      set((state) => {
        const components = { ...state.components, [component.id]: component };
        const next = { ...state, components };
        saveData({ rack: next.rack, devices: next.devices, games: next.games, components: next.components });
        return next;
      });
    },

    updateComponent: (id, updates) => {
      set((state) => {
        const component = state.components[id];
        if (!component) return state;
        const components = { ...state.components, [id]: { ...component, ...updates } };
        const next = { ...state, components };
        saveData({ rack: next.rack, devices: next.devices, games: next.games, components: next.components });
        return next;
      });
    },

    removeComponent: (id) => {
      set((state) => {
        const { [id]: _, ...components } = state.components;
        const next = {
          ...state,
          components,
          selectedComponentId: state.selectedComponentId === id ? null : state.selectedComponentId,
        };
        saveData({ rack: next.rack, devices: next.devices, games: next.games, components: next.components });
        return next;
      });
    },

    duplicateComponent: (id) => {
      const state = get();
      const source = state.components[id];
      if (!source) return null;
      const newId = `comp-${Date.now()}`;
      const clone: Component = {
        ...source,
        id: newId,
        name: `${source.name} (copy)`,
        systemId: null,
      };
      const components = { ...state.components, [newId]: clone };
      const next = { ...state, components };
      saveData({ rack: next.rack, devices: next.devices, games: next.games, components: next.components });
      set({ components });
      return newId;
    },

    moveComponent: (componentId, systemId) => {
      set((state) => {
        const component = state.components[componentId];
        if (!component) return state;
        const components = {
          ...state.components,
          [componentId]: { ...component, systemId },
        };
        const next = { ...state, components };
        saveData({ rack: next.rack, devices: next.devices, games: next.games, components: next.components });
        return next;
      });
    },

    renameComponentType: (oldType, newType) => {
      const trimmed = newType.trim();
      if (!trimmed || trimmed.toLowerCase() === oldType.toLowerCase()) return;
      set((state) => {
        const oldKey = oldType.toLowerCase();
        const components = { ...state.components };
        let changed = false;
        for (const [id, comp] of Object.entries(state.components)) {
          if (comp.type.toLowerCase() === oldKey) {
            components[id] = { ...comp, type: trimmed };
            changed = true;
          }
        }

        const placeholderRenames = { ...state.placeholderRenames };
        const existingMappedFrom = Object.entries(placeholderRenames).find(
          ([, v]) => v.toLowerCase() === oldKey,
        )?.[0];
        if (existingMappedFrom) {
          placeholderRenames[existingMappedFrom] = trimmed;
        } else {
          placeholderRenames[oldKey] = trimmed;
        }
        localStorage.setItem('rack-manager-placeholder-renames', JSON.stringify(placeholderRenames));

        const next = { ...state, components, placeholderRenames };
        if (changed) {
          saveData({ rack: next.rack, devices: next.devices, games: next.games, components: next.components });
        }
        return next;
      });
    },

    exportData: () => {
      const { rack, devices, games, components } = get();
      return JSON.stringify({ rack, devices, games, components }, null, 2);
    },

    importData: (json) => {
      try {
        const data = migrateData(JSON.parse(json) as AppData);
        // User explicitly chose to replace data — bypass the server-side guard.
        saveData(data, { force: true });
        set({ ...data, selectedDeviceId: null, selectedGameId: null, selectedComponentId: null, activeTab: 'system' });
      } catch (e) {
        console.error('Invalid import data:', e);
      }
    },

    resetData: () => {
      const data = migrateData(initialData as unknown as AppData);
      // Reset is a deliberate destructive action — bypass the guard.
      saveData(data, { force: true });
      set({ ...data, selectedDeviceId: null, selectedGameId: null, selectedComponentId: null, activeTab: 'system' });
    },

    syncFromServer: async () => {
      const data = await loadFromServer();
      if (data) {
        set({ ...data });
      }
    },

    backfillSteamRequirements: async () => {
      const { games } = get();
      const gamesToBackfill = Object.values(games).filter(
        (g) => g.requirementsHtml === null && g.name.trim()
      );
      if (gamesToBackfill.length === 0) return;

      try {
        const res = await fetch('/api/steam-backfill', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(
            gamesToBackfill.map((g) => ({ id: g.id, name: g.name, steamAppId: g.steamAppId }))
          ),
        });
        if (!res.ok) return;
        const results = await res.json() as { id: string; steamAppId: number; requirementsHtml: { minimum: string | null; recommended: string | null } }[];

        set((state) => {
          const updatedGames = { ...state.games };
          for (const result of results) {
            const existing = updatedGames[result.id];
            if (existing) {
              updatedGames[result.id] = {
                ...existing,
                steamAppId: result.steamAppId,
                requirementsHtml: result.requirementsHtml,
              };
            }
          }
          const next = { ...state, games: updatedGames };
          saveData({ rack: next.rack, devices: next.devices, games: next.games, components: next.components });
          return { games: updatedGames };
        });
      } catch {
        // Backfill failed silently
      }
    },
  };
});
