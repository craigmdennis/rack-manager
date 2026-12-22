import type { AppData, Device, Game, Component, SvgTemplate, SystemStatus } from '../types';
import { CURRENT_SCHEMA_VERSION } from '../types';
import { normalizeLayout, firstFit, lastUsedU, type Layout } from '../lib/rack-layout';
import { matchTemplate } from '../components/SVG/matcher';
import { KVM_MOUNT_ID, OLD_MOUNT_IDS } from '../components/SVG/templates/kvm-mount-options';

/** Any stored shape up to and including the current one. */
type V1Data = Omit<AppData, 'schemaVersion' | 'rack' | 'templates'> & {
  schemaVersion?: number;
  rack: { totalU: number; slots?: { startU: number; deviceId: string }[] };
  templates?: AppData['templates'];
};

const COMPONENT_TYPE_LABELS: Record<string, string> = {
  cpu: 'CPU', gpu: 'GPU', motherboard: 'Motherboard',
  ram: 'RAM', psu: 'PSU', cooler: 'Cooler', storage: 'Storage',
};

function migrateLegacy(data: V1Data): V1Data {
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
        return data;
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
    ...data,
    rack: data.rack,
    devices,
    games: migratedGames,
    components: migratedComponents,
  };
}

/** One generated drawing may exist for each product at each U size. Two drawings with the same key are duplicates. */
export const templateKey = (t: Pick<SvgTemplate, 'productName' | 'uSize'>) => `${t.productName.trim().toLowerCase()}|${t.uSize}`;

/**
 * Brings any stored shape to the current schema. Safe to run on current data: it also repairs
 * rack positions (overlaps, devices outside the rack), so it runs on every load.
 */
export function migrateData(raw: AppData | V1Data): AppData {
  const data = raw.schemaVersion === CURRENT_SCHEMA_VERSION ? (raw as V1Data) : migrateLegacy(raw as V1Data);
  const slotOf = new Map((data.rack.slots ?? []).map((s) => [s.deviceId, s.startU]));
  const all = Object.values(data.devices);
  // null means "in storage" and is kept; undefined is data from before devices stored a position.
  const startOf = (d: Device) => (d.startU !== undefined ? d.startU : slotOf.get(d.id));

  const placed = normalizeLayout(
    all.filter((d) => startOf(d) != null).map((d) => ({ id: d.id, uSize: d.uSize, startU: startOf(d)! })),
    data.rack.totalU,
  );
  const layout: Layout = placed.layout;
  let totalU = placed.totalU;
  // A device that had no slot goes in the first free position; the rack grows if there is none.
  for (const d of all.filter((d) => startOf(d) === undefined)) {
    const startU = firstFit(layout, totalU, d.uSize) ?? lastUsedU(layout) + 1;
    layout.push({ id: d.id, uSize: d.uSize, startU });
    totalU = Math.max(totalU, startU + d.uSize - 1);
  }
  const startU = new Map(layout.map((d) => [d.id, d.startU]));

  const devices: Record<string, Device> = {};
  for (const d of all) {
    // The two fixed mount drawings became one drawing with choices.
    const oldMount = d.templateId ? OLD_MOUNT_IDS[d.templateId] : undefined;
    devices[d.id] = {
      ...d,
      startU: startU.get(d.id) ?? null,
      templateId: oldMount ? KVM_MOUNT_ID : d.templateId !== undefined ? d.templateId : matchTemplate(d.productName),
      ...(oldMount && { mount: oldMount }),
    };
  }
  // A generated drawing exists only while a device uses it. The store removes one when its device
  // changes; this removes any that became unused another way, such as a direct edit of the data file.
  const usedTemplates = new Set(Object.values(devices).map((d) => d.templateId));
  const used = Object.values(data.templates ?? {}).filter((t) => usedTemplates.has(t.id));
  // Of two drawings in use for one product, the most recent stays and every device moves to it.
  const newest = new Map<string, SvgTemplate>();
  for (const t of used.sort((a, b) => a.createdAt.localeCompare(b.createdAt))) newest.set(templateKey(t), t);
  const templates: Record<string, SvgTemplate> = {};
  for (const t of newest.values()) templates[t.id] = t;
  for (const t of used) {
    const keep = newest.get(templateKey(t))!;
    if (keep.id === t.id) continue;
    for (const d of Object.values(devices)) if (d.templateId === t.id) devices[d.id] = { ...d, templateId: keep.id };
  }
  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    rack: { totalU },
    devices,
    games: data.games,
    components: data.components,
    templates,
  };
}
