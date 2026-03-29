import { create } from 'zustand';
import type { AppData, Device, Game, RackSlot } from '../types';
import initialData from '../data/initial-data.json';

const STORAGE_KEY = 'rack-manager-data';

function loadData(): AppData {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored) {
    try {
      return JSON.parse(stored) as AppData;
    } catch {
      // Fall through to initial data
    }
  }
  return initialData as AppData;
}

function saveData(data: AppData) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  // Fire-and-forget save to server for cross-device sync
  fetch('/api/data', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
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
      const data = await res.json();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      return data as AppData;
    }
  } catch {
    // Server not available
  }
  return null;
}

interface AppStore extends AppData {
  selectedDeviceId: string | null;
  selectedGameId: string | null;
  activeTab: 'system' | 'games' | 'budget';
  theme: 'light' | 'dark';
  creatingDevice: boolean;
  creatingGame: boolean;
  creatingAtU: number | null;

  selectDevice: (id: string | null) => void;
  selectGame: (id: string | null) => void;
  setActiveTab: (tab: 'system' | 'games' | 'budget') => void;
  toggleTheme: () => void;

  // Rack
  setTotalU: (totalU: number) => void;
  reorderSlots: (slots: RackSlot[]) => void;
  addDevice: (device: Device, startU: number) => void;
  removeDevice: (id: string) => void;
  updateDevice: (id: string, updates: Partial<Device>) => void;
  moveDevice: (deviceId: string, targetU: number) => boolean;

  // Creating
  startCreatingDevice: (atU?: number) => void;
  startCreatingGame: () => void;
  stopCreating: () => void;

  // Games
  addGame: (game: Game) => void;
  updateGame: (id: string, updates: Partial<Game>) => void;
  removeGame: (id: string) => void;
  assignGame: (gameId: string, systemId: string) => void;
  unassignGame: (gameId: string, systemId: string) => void;

  // Data management
  exportData: () => string;
  importData: (json: string) => void;
  resetData: () => void;
  syncFromServer: () => Promise<void>;
}

export const useStore = create<AppStore>((set, get) => {
  const initial = loadData();

  // Hydrate from server on startup
  loadFromServer().then((serverData) => {
    if (serverData) {
      set({ ...serverData });
    }
  });

  return {
    ...initial,
    selectedDeviceId: null,
    selectedGameId: null,
    activeTab: 'system',
    theme: (localStorage.getItem('rack-manager-theme') as 'light' | 'dark') || 'light',
    creatingDevice: false,
    creatingGame: false,
    creatingAtU: null,

    selectDevice: (id) => set({ selectedDeviceId: id, activeTab: 'system' }),
    selectGame: (id) => set({ selectedGameId: id }),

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
        saveData({ rack: next.rack, devices: next.devices, games: next.games });
        return next;
      });
    },

    reorderSlots: (slots) => {
      set((state) => {
        const next = { ...state, rack: { ...state.rack, slots } };
        saveData({ rack: next.rack, devices: next.devices, games: next.games });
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
        saveData({ rack: next.rack, devices: next.devices, games: next.games });
        return next;
      });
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
        const next = {
          ...state,
          devices,
          games,
          rack: { ...state.rack, slots },
          selectedDeviceId: state.selectedDeviceId === id ? null : state.selectedDeviceId,
        };
        saveData({ rack: next.rack, devices: next.devices, games: next.games });
        return next;
      });
    },

    updateDevice: (id, updates) => {
      set((state) => {
        const device = state.devices[id];
        if (!device) return state;
        const devices = { ...state.devices, [id]: { ...device, ...updates } };
        const next = { ...state, devices };
        saveData({ rack: next.rack, devices: next.devices, games: next.games });
        return next;
      });
    },

    moveDevice: (deviceId, targetU) => {
      const state = get();
      const { rack, devices } = state;
      const without = rack.slots.filter((s) => s.deviceId !== deviceId);
      const preview = [...without, { startU: targetU, deviceId }];
      preview.sort((a, b) => {
        if (a.startU !== b.startU) return a.startU - b.startU;
        if (a.deviceId === deviceId) return -1;
        if (b.deviceId === deviceId) return 1;
        return 0;
      });

      for (let i = 1; i < preview.length; i++) {
        const prev = preview[i - 1];
        const prevDevice = devices[prev.deviceId];
        if (!prevDevice) continue;
        const prevEnd = prev.startU + prevDevice.uSize;
        if (preview[i].startU < prevEnd) {
          preview[i] = { ...preview[i], startU: prevEnd };
        }
      }

      const last = preview[preview.length - 1];
      const lastDevice = devices[last.deviceId];
      if (lastDevice && last.startU + lastDevice.uSize - 1 > rack.totalU) {
        return false;
      }

      const next = { ...state, rack: { ...rack, slots: preview } };
      saveData({ rack: next.rack, devices: next.devices, games: next.games });
      set(next);
      return true;
    },

    startCreatingDevice: (atU?: number) => set({
      creatingDevice: true,
      creatingAtU: atU ?? null,
      creatingGame: false,
      selectedDeviceId: null,
      selectedGameId: null,
    }),

    startCreatingGame: () => set({
      creatingGame: true,
      creatingDevice: false,
      creatingAtU: null,
      selectedDeviceId: null,
      selectedGameId: null,
    }),

    stopCreating: () => set({ creatingDevice: false, creatingGame: false, creatingAtU: null }),

    addGame: (game) => {
      set((state) => {
        const games = { ...state.games, [game.id]: game };
        const next = { ...state, games };
        saveData({ rack: next.rack, devices: next.devices, games: next.games });
        return next;
      });
    },

    updateGame: (id, updates) => {
      set((state) => {
        const game = state.games[id];
        if (!game) return state;
        const games = { ...state.games, [id]: { ...game, ...updates } };
        const next = { ...state, games };
        saveData({ rack: next.rack, devices: next.devices, games: next.games });
        return next;
      });
    },

    removeGame: (id) => {
      set((state) => {
        const { [id]: _, ...games } = state.games;
        const next = { ...state, games };
        saveData({ rack: next.rack, devices: next.devices, games: next.games });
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
        saveData({ rack: next.rack, devices: next.devices, games: next.games });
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
        saveData({ rack: next.rack, devices: next.devices, games: next.games });
        return next;
      });
    },

    exportData: () => {
      const { rack, devices, games } = get();
      return JSON.stringify({ rack, devices, games }, null, 2);
    },

    importData: (json) => {
      try {
        const data = JSON.parse(json) as AppData;
        saveData(data);
        set({ ...data, selectedDeviceId: null, activeTab: 'system' });
      } catch (e) {
        console.error('Invalid import data:', e);
      }
    },

    resetData: () => {
      const data = initialData as AppData;
      saveData(data);
      set({ ...data, selectedDeviceId: null, activeTab: 'system' });
    },

    syncFromServer: async () => {
      const data = await loadFromServer();
      if (data) {
        set({ ...data });
      }
    },
  };
});
