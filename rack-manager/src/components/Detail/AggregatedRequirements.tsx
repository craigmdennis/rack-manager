import { useStore } from '../../store/store';
import { getGpuTier, normalizeGpuName } from '../../data/gpu-tiers';
import { getCpuTier, normalizeCpuName } from '../../data/cpu-tiers';
import type { AggregatedRequirement, RequirementStatus, Game, Component } from '../../types';

function compareHardware(
  actualName: string | null, targetName: string,
  getTier: (name: string) => number | null, normalize: (name: string) => string | null
): { actual: string; status: RequirementStatus } {
  if (!actualName) return { actual: 'TBD', status: 'grey' };
  if (!targetName) return { actual: normalize(actualName) || actualName, status: 'grey' };
  const actualTier = getTier(actualName);
  const targetTier = getTier(targetName);
  const displayName = normalize(actualName) || actualName;
  if (actualTier === null || targetTier === null) return { actual: displayName, status: 'grey' };
  if (actualTier >= targetTier) return { actual: displayName, status: 'green' };
  if (actualTier >= targetTier - 5) return { actual: displayName, status: 'amber' };
  return { actual: displayName, status: 'red' };
}

function findComponentByType(components: Component[], type: string): string | null {
  const comp = components.find((c) => c.type.toLowerCase() === type.toLowerCase());
  return comp?.name || null;
}

export function computeAggregatedRequirements(games: Game[], assignedComponents: Component[]): AggregatedRequirement[] {
  if (games.length === 0) return [];
  let highestGpu = ''; let highestGpuTier = -1;
  for (const game of games) { const tier = getGpuTier(game.requirements.recGpu); if (tier !== null && tier > highestGpuTier) { highestGpuTier = tier; highestGpu = normalizeGpuName(game.requirements.recGpu) || game.requirements.recGpu; } }
  let highestCpu = ''; let highestCpuTier = -1;
  for (const game of games) { const tier = getCpuTier(game.requirements.recCpu); if (tier !== null && tier > highestCpuTier) { highestCpuTier = tier; highestCpu = normalizeCpuName(game.requirements.recCpu) || game.requirements.recCpu; } }
  const highestRam = Math.max(...games.map((g) => g.requirements.recRam).filter((r) => r > 0), 0);
  const totalStorage = games.reduce((sum, g) => sum + (g.storageGb || 0), 0);
  const results: AggregatedRequirement[] = [];

  const gpuName = findComponentByType(assignedComponents, 'GPU');
  const gpu = compareHardware(gpuName, highestGpu, getGpuTier, normalizeGpuName);
  results.push({ label: 'GPU', target: highestGpu || '—', actual: gpu.actual, status: highestGpu ? gpu.status : 'grey' });

  const cpuName = findComponentByType(assignedComponents, 'CPU');
  const cpu = compareHardware(cpuName, highestCpu, getCpuTier, normalizeCpuName);
  results.push({ label: 'CPU', target: highestCpu || '—', actual: cpu.actual, status: highestCpu ? cpu.status : 'grey' });

  const ramName = findComponentByType(assignedComponents, 'RAM');
  let ramStatus: RequirementStatus = 'grey'; let ramDisplay = 'TBD';
  if (ramName) {
    const match = ramName.match(/(\d+)\s*GB/i);
    if (match && highestRam > 0) { const actualGb = parseInt(match[1], 10); ramDisplay = `${actualGb}GB`; if (actualGb >= highestRam) ramStatus = 'green'; else if (actualGb >= highestRam * 0.75) ramStatus = 'amber'; else ramStatus = 'red'; }
    else { ramDisplay = ramName; }
  }
  results.push({ label: 'RAM', target: highestRam > 0 ? `${highestRam}GB` : '—', actual: ramDisplay, status: highestRam > 0 ? ramStatus : 'grey' });

  const storageName = findComponentByType(assignedComponents, 'Storage');
  let storageStatus: RequirementStatus = 'grey'; let storageDisplay = 'TBD';
  if (storageName) {
    const tbMatch = storageName.match(/(\d+)\s*TB/i); const gbMatch = storageName.match(/(\d+)\s*GB/i);
    let actualGb = 0;
    if (tbMatch) { actualGb = parseInt(tbMatch[1], 10) * 1000; storageDisplay = storageName; }
    else if (gbMatch) { actualGb = parseInt(gbMatch[1], 10); storageDisplay = storageName; }
    if (actualGb > 0 && totalStorage > 0) { if (actualGb >= totalStorage) storageStatus = 'green'; else if (actualGb >= totalStorage * 0.75) storageStatus = 'amber'; else storageStatus = 'red'; }
  }
  results.push({ label: 'Storage', target: totalStorage > 0 ? `${totalStorage}GB` : '—', actual: storageDisplay, status: totalStorage > 0 ? storageStatus : 'grey' });
  return results;
}

const STATUS_DOT: Record<string, string> = { green: 'bg-green-500', amber: 'bg-amber-500', red: 'bg-red-500', grey: 'bg-gray-400' };
const STATUS_LABEL: Record<string, string> = { green: 'Meets requirements', amber: 'Below recommended', red: 'Below minimum', grey: 'Unknown' };

interface Props { deviceId: string; }

export function AggregatedRequirements({ deviceId }: Props) {
  const { games, devices, components } = useStore();
  const device = devices[deviceId];
  if (!device?.system) return null;
  const assignedGames = Object.values(games).filter((g) => g.systemIds.includes(deviceId));
  const assignedComponents = Object.values(components).filter((c) => c.systemIds.includes(deviceId));
  const requirements = computeAggregatedRequirements(assignedGames, assignedComponents);
  if (requirements.length === 0) return null;

  return (
    <div className="mb-5 p-3.5 bg-bg-secondary rounded-lg">
      <div className="text-[10px] uppercase tracking-widest text-text-muted mb-2">Minimum Requirements (1440p 60fps)</div>
      <div className="flex flex-col gap-1.5">
        {requirements.map((req) => (
          <div key={req.label} className="grid grid-cols-[60px_1fr_1fr_8px] gap-2 items-center py-1.5 text-[11px]">
            <span className="text-text-muted font-semibold uppercase text-[9px]">{req.label}</span>
            <span className="text-text-secondary">{req.target}</span>
            <span className="text-text-primary">{req.actual}</span>
            <span className={`w-2 h-2 rounded-full ${STATUS_DOT[req.status]}`} aria-label={STATUS_LABEL[req.status]} title={STATUS_LABEL[req.status]} />
          </div>
        ))}
      </div>
    </div>
  );
}
