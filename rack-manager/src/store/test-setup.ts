// Minimal polyfills so `./store` can load under Vitest's Node environment.
// Import this module BEFORE `./store` in any test file.

const localStore = new Map<string, string>();

Object.assign(globalThis, {
  localStorage: {
    getItem: (k: string) => localStore.get(k) ?? null,
    setItem: (k: string, v: string) => { localStore.set(k, v); },
    removeItem: (k: string) => { localStore.delete(k); },
    clear: () => localStore.clear(),
    get length() { return localStore.size; },
    key: (i: number) => Array.from(localStore.keys())[i] ?? null,
  } satisfies Storage,
  fetch: ((() =>
    Promise.resolve({
      ok: false,
      status: 500,
      json: async () => ({}),
    })) as unknown) as typeof fetch,
});

export function resetLocalStorage(): void {
  localStore.clear();
}
