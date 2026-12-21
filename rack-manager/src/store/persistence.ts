import type { AppData } from '../types';
import { CURRENT_SCHEMA_VERSION } from '../types';
import { migrateData } from './migrate';
import initialData from '../data/initial-data.json';

const STORAGE_KEY = 'rack-manager-data';

export const seedData = (): AppData => migrateData(initialData as unknown as AppData);

export function loadData(): AppData {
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
  return seedData();
}

function saveLocal(data: AppData) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

/** The data part of `state`, as it is stored. Callers pass the whole store state. */
export function dataOf({ rack, devices, games, components, templates }: AppData): AppData {
  return { schemaVersion: CURRENT_SCHEMA_VERSION, rack, devices, games, components, templates };
}

/** Saves the data part of `state` to localStorage and to the server. */
export function saveData(state: AppData, opts: { force?: boolean } = {}) {
  const body = JSON.stringify(dataOf(state)); // serialised once for both destinations
  localStorage.setItem(STORAGE_KEY, body);
  // Fire-and-forget save to server for cross-device sync
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (opts.force) headers['X-Force-Overwrite'] = 'true';
  fetch('/api/data', {
    method: 'POST',
    headers,
    body,
  }).catch(() => {
    // Server not available — localStorage still works as fallback
  });
}

// Load from server, falling back to localStorage/initial data
export async function loadFromServer(): Promise<AppData | null> {
  try {
    const res = await fetch('/api/data');
    if (res.ok) {
      const data = migrateData(await res.json() as AppData);
      saveLocal(data);
      return data;
    }
  } catch {
    // Server not available
  }
  return null;
}

