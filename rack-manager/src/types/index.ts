export type DeviceType = 'system' | 'network' | 'power' | 'cooling' | 'storage' | 'utility' | 'shelf';
export type SystemStatus = 'active' | 'planning' | 'retired';

export interface Component {
  id: string;
  name: string;
  type: string;
  priceSek: number | null;
  owned: boolean;
  systemId: string | null;
}

export interface SystemInfo {
  user: string;
  status: SystemStatus;
  peripherals: string[];
}

export interface Device {
  id: string;
  name: string;
  productName: string;
  type: DeviceType;
  uSize: number;
  system: SystemInfo | null;
}

export interface GameRequirements {
  minGpu: string;
  recGpu: string;
  minCpu: string;
  recCpu: string;
  minRam: number;
  recRam: number;
}

export interface Game {
  id: string;
  name: string;
  coverArt: string | null;
  resolution: string;
  storageGb: number | null;
  requirements: GameRequirements;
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
  rack: Rack;
  devices: Record<string, Device>;
  games: Record<string, Game>;
  components: Record<string, Component>;
}

export type RequirementStatus = 'green' | 'amber' | 'red' | 'grey';

export interface AggregatedRequirement {
  label: string;
  target: string;
  actual: string;
  status: RequirementStatus;
}
