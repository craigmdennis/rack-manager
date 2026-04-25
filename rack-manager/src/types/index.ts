export type DeviceType = 'system' | 'network' | 'power' | 'cooling' | 'storage' | 'utility' | 'shelf';
export type SystemStatus = 'active' | 'planning' | 'retired';

export interface Component {
  id: string;
  name: string;
  type: string;
  priceSek: number | null;
  owned: boolean;
  systemId: string | null;
  imageUrl: string | null;
}

export interface SystemInfo {
  user: string;
  status: SystemStatus;
}

export interface Device {
  id: string;
  name: string;
  productName: string;
  type: DeviceType;
  uSize: number;
  system: SystemInfo | null;
}

export interface Game {
  id: string;
  name: string;
  coverArt: string | null;
  steamAppId: number | null;
  resolution: string;
  storageGb: number | null;
  requirementsHtml: {
    minimum: string | null;
    recommended: string | null;
  } | null;
  systemIds: string[];
}

export interface RackSlot {
  startU: number;
  deviceId: string;
}

export interface Rack {
  totalU: number;
  slots: RackSlot[];
}

export interface AppData {
  schemaVersion?: number;
  rack: Rack;
  devices: Record<string, Device>;
  games: Record<string, Game>;
  components: Record<string, Component>;
}

export const CURRENT_SCHEMA_VERSION = 1;

