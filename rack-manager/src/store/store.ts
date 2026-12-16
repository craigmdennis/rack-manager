import { create } from 'zustand';
import type { AppData, Device, Game, Component, SvgTemplate } from '../types';
import { CURRENT_SCHEMA_VERSION } from '../types';
import { type Layout, racked, isValidLayout, compactLayout, fitsAt } from '../lib/rack-layout';
import { migrateData, templateKey } from './migrate';
import { loadData, saveData, loadFromServer, seedData } from './persistence';

export { migrateData };

/** Drops the generated template `id` once no device uses it. */
function withoutUnused(
  templates: Record<string, SvgTemplate>,
  devices: Record<string, Device>,
  id: string | null | undefined,
): Record<string, SvgTemplate> {
  if (!id || !templates[id] || Object.values(devices).some((d) => d.templateId === id)) return templates;
  const { [id]: _unused, ...rest } = templates;
  return rest;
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
  addDevice: (device: Device) => void;
  removeDevice: (id: string) => void;
  updateDevice: (id: string, updates: Partial<Device>) => void;
  compactRack: () => void;
  setLayout: (layout: Layout) => void;
  saveTemplate: (template: SvgTemplate) => void;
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
  /** Deletes every part of this type, which removes its row from the Parts view. */
  removeComponentType: (type: string) => void;

  // Data management
  exportData: () => string;
  importData: (json: string) => void;
  resetData: () => void;
  syncFromServer: () => Promise<void>;
  backfillSteamRequirements: () => Promise<void>;
  /** Adds every game the Steam account owns that is not here yet. Never removes a game. Throws with the server's message. */
  syncSteamLibrary: (steamId: string) => Promise<{ added: number; owned: number }>;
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

    // The rack grows and shrinks at the top, so every device keeps its printed U number (U1 is the
    // bottom). startU counts rows from the top, so it shifts by the change. A device that no longer
    // fits goes to storage.
    setTotalU: (totalU) => {
      set((state) => {
        if (totalU < 1) return state;
        const shift = totalU - state.rack.totalU;
        const devices = Object.fromEntries(Object.entries(state.devices).map(([id, d]) => {
          if (d.startU == null) return [id, d];
          const startU = d.startU + shift;
          return [id, { ...d, startU: startU >= 1 ? startU : null }];
        }));
        const next = { ...state, rack: { totalU }, devices };
        saveData(next);
        return next;
      });
    },

    addDevice: (device) => {
      set((state) => {
        if (device.startU != null && !fitsAt(racked(state.devices), state.rack.totalU, device.startU, device.uSize)) return state;
        const next = { ...state, devices: { ...state.devices, [device.id]: device } };
        saveData(next);
        return next;
      });
    },

    compactRack: () => get().setLayout(compactLayout(racked(get().devices))),

    setLayout: (layout) => {
      set((state) => {
        const devices = { ...state.devices };
        for (const { id, startU } of layout) {
          if (devices[id] && devices[id].startU !== startU) devices[id] = { ...devices[id], startU };
        }
        if (!isValidLayout(racked(devices), state.rack.totalU)) return state;
        const next = { ...state, devices };
        saveData(next);
        return next;
      });
    },

    removeDevice: (id) => {
      set((state) => {
        const { [id]: removed, ...devices } = state.devices;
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
          templates: withoutUnused(state.templates, devices, removed?.templateId),
          selectedDeviceId: state.selectedDeviceId === id ? null : state.selectedDeviceId,
        };
        saveData(next);
        return next;
      });
    },

    updateDevice: (id, updates) => {
      set((state) => {
        const device = state.devices[id];
        if (!device) return state;
        const updated = { ...device, ...updates };
        // startU null puts the device in storage; a number racks it, and must fit.
        if (updated.startU != null && !fitsAt(racked(state.devices), state.rack.totalU, updated.startU, updated.uSize, id)) return state;
        // A generated SVG is drawn for one U size.
        const generated = updated.templateId ? state.templates[updated.templateId] : undefined;
        if (generated && generated.uSize !== updated.uSize) updated.templateId = null;
        const devices = { ...state.devices, [id]: updated };
        const next = { ...state, devices, templates: withoutUnused(state.templates, devices, device.templateId) };
        saveData(next);
        return next;
      });
    },

    saveTemplate: (template) => {
      set((state) => {
        // One drawing for each product: the new one replaces any older drawing of the same product
        // and U size, and every device that used the older one moves to the new one.
        const replaced = new Set(Object.values(state.templates).filter((t) => t.id !== template.id && templateKey(t) === templateKey(template)).map((t) => t.id));
        const templates = Object.fromEntries(Object.entries({ ...state.templates, [template.id]: template }).filter(([id]) => !replaced.has(id)));
        const devices = Object.fromEntries(Object.entries(state.devices).map(([id, d]) => [id, d.templateId && replaced.has(d.templateId) ? { ...d, templateId: template.id } : d]));
        const next = { ...state, devices, templates };
        saveData(next);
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
        saveData(next);
        return next;
      });
    },

    updateGame: (id, updates) => {
      set((state) => {
        const game = state.games[id];
        if (!game) return state;
        const games = { ...state.games, [id]: { ...game, ...updates } };
        const next = { ...state, games };
        saveData(next);
        return next;
      });
    },

    removeGame: (id) => {
      set((state) => {
        const { [id]: _, ...games } = state.games;
        const next = { ...state, games };
        saveData(next);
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
        saveData(next);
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
        saveData(next);
        return next;
      });
    },

    addComponent: (component) => {
      set((state) => {
        const components = { ...state.components, [component.id]: component };
        const next = { ...state, components };
        saveData(next);
        return next;
      });
    },

    updateComponent: (id, updates) => {
      set((state) => {
        const component = state.components[id];
        if (!component) return state;
        const components = { ...state.components, [id]: { ...component, ...updates } };
        const next = { ...state, components };
        saveData(next);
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
        saveData(next);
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
      saveData(next);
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
        saveData(next);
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
          saveData(next);
        }
        return next;
      });
    },

    removeComponentType: (type) => {
      set((state) => {
        const key = type.toLowerCase();
        const components = Object.fromEntries(Object.entries(state.components).filter(([, c]) => c.type.toLowerCase() !== key));
        const next = {
          ...state,
          components,
          selectedComponentId: state.selectedComponentId && !components[state.selectedComponentId] ? null : state.selectedComponentId,
        };
        saveData(next);
        return next;
      });
    },

    exportData: () => {
      const { rack, devices, games, components, templates } = get();
      return JSON.stringify({ schemaVersion: CURRENT_SCHEMA_VERSION, rack, devices, games, components, templates }, null, 2);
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
      const data = seedData();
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

    syncSteamLibrary: async (steamId) => {
      const res = await fetch(`/api/steam-library?steamId=${encodeURIComponent(steamId)}`);
      const body = await res.json().catch(() => ({})) as { games?: { appId: number; name: string; coverUrl?: string }[]; error?: string };
      if (!res.ok || !body.games) throw new Error(body.error || `Steam sync failed (${res.status})`);

      let added = 0;
      set((state) => {
        const games = { ...state.games };
        const byAppId = new Set(Object.values(games).map((g) => g.steamAppId));
        // A game added by hand before the sync has a name but may have no app id yet.
        const byName = new Map(Object.values(games).filter((g) => g.steamAppId == null).map((g) => [g.name.trim().toLowerCase(), g]));
        for (const { appId, name, coverUrl } of body.games!) {
          if (byAppId.has(appId)) continue;
          const manual = byName.get(name.trim().toLowerCase());
          if (manual) {
            games[manual.id] = { ...manual, steamAppId: appId };
            continue;
          }
          const id = `steam-${appId}`;
          games[id] = {
            id,
            name,
            coverArt: coverUrl ?? null,
            steamAppId: appId,
            resolution: '1440p',
            storageGb: null,
            requirementsHtml: null,
            systemIds: [],
          };
          added++;
        }
        const next = { ...state, games };
        saveData(next);
        return next;
      });
      void get().backfillSteamRequirements();
      return { added, owned: body.games.length };
    },

    backfillSteamRequirements: async () => {
      const { games } = get();
      // 25 per call: the server asks the Steam store once per game, and a synced library can
      // hold hundreds. The rest fill in on later loads.
      const gamesToBackfill = Object.values(games).filter(
        (g) => g.requirementsHtml === null && g.name.trim()
      ).slice(0, 25);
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
          saveData(next);
          return { games: updatedGames };
        });
      } catch {
        // Backfill failed silently
      }
    },
  };
});
