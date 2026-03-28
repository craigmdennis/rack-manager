export type DeviceType = 'system' | 'network' | 'power' | 'cooling' | 'storage' | 'utility';
export type SystemStatus = 'active' | 'planning' | 'retired';
export type GameStatus = 'target' | 'playable' | 'playing' | 'completed';
export type ShoppingStatus = 'looking' | 'found' | 'purchased';

export interface Components {
  cpu: string | null;
  gpu: string | null;
  motherboard: string | null;
  ram: string | null;
  psu: string | null;
  cooler: string | null;
  storage: string | null;
}

export interface BudgetItem {
  part: string;
  target: string;
  maxSek: number;
  goodDealSek: number;
  status: ShoppingStatus;
}

export interface SystemInfo {
  user: string;
  status: SystemStatus;
  components: Components;
  peripherals: string[];
  budget: number | null;
  spent: number | null;
  budgetItems: BudgetItem[];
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
  status: GameStatus;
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
}

export type RequirementStatus = 'green' | 'amber' | 'red' | 'grey';

export interface AggregatedRequirement {
  label: string;
  target: string;
  actual: string;
  status: RequirementStatus;
}
