import { useStore } from '../../store/store';
import { getGpuTier, normalizeGpuName } from '../../data/gpu-tiers';
import { getCpuTier, normalizeCpuName } from '../../data/cpu-tiers';
import type { AggregatedRequirement, RequirementStatus, Game, Components } from '../../types';
import './DetailPanel.css';

function compareHardware(
  actualName: string | null,
  targetName: string,
  getTier: (name: string) => number | null,
  normalize: (name: string) => string | null
): { actual: string; status: RequirementStatus } {
  if (!actualName) return { actual: 'TBD', status: 'grey' };
  if (!targetName) return { actual: normalize(actualName) || actualName, status: 'grey' };

  const actualTier = getTier(actualName);
  const targetTier = getTier(targetName);

  const displayName = normalize(actualName) || actualName;

  if (actualTier === null || targetTier === null) {
    return { actual: displayName, status: 'grey' };
  }

  if (actualTier >= targetTier) return { actual: displayName, status: 'green' };
  if (actualTier >= targetTier - 5) return { actual: displayName, status: 'amber' };
  return { actual: displayName, status: 'red' };
}

export function computeAggregatedRequirements(
  games: Game[],
  components: Components
): AggregatedRequirement[] {
  if (games.length === 0) return [];

  // Find highest recommended GPU
  let highestGpu = '';
  let highestGpuTier = -1;
  for (const game of games) {
    const tier = getGpuTier(game.requirements.recGpu);
    if (tier !== null && tier > highestGpuTier) {
      highestGpuTier = tier;
      highestGpu = normalizeGpuName(game.requirements.recGpu) || game.requirements.recGpu;
    }
  }

  // Find highest recommended CPU
  let highestCpu = '';
  let highestCpuTier = -1;
  for (const game of games) {
    const tier = getCpuTier(game.requirements.recCpu);
    if (tier !== null && tier > highestCpuTier) {
      highestCpuTier = tier;
      highestCpu = normalizeCpuName(game.requirements.recCpu) || game.requirements.recCpu;
    }
  }

  // Highest RAM
  const highestRam = Math.max(...games.map((g) => g.requirements.recRam).filter((r) => r > 0), 0);

  // Sum storage
  const totalStorage = games.reduce((sum, g) => sum + (g.storageGb || 0), 0);

  const results: AggregatedRequirement[] = [];

  // GPU
  const gpu = compareHardware(components.gpu, highestGpu, getGpuTier, normalizeGpuName);
  results.push({
    label: 'GPU',
    target: highestGpu || '—',
    actual: gpu.actual,
    status: highestGpu ? gpu.status : 'grey',
  });

  // CPU
  const cpu = compareHardware(components.cpu, highestCpu, getCpuTier, normalizeCpuName);
  results.push({
    label: 'CPU',
    target: highestCpu || '—',
    actual: cpu.actual,
    status: highestCpu ? cpu.status : 'grey',
  });

  // RAM
  const ramActual = components.ram;
  let ramStatus: RequirementStatus = 'grey';
  let ramDisplay = 'TBD';
  if (ramActual) {
    const match = ramActual.match(/(\d+)\s*GB/i);
    if (match && highestRam > 0) {
      const actualGb = parseInt(match[1], 10);
      ramDisplay = `${actualGb}GB`;
      if (actualGb >= highestRam) ramStatus = 'green';
      else if (actualGb >= highestRam * 0.75) ramStatus = 'amber';
      else ramStatus = 'red';
    } else {
      ramDisplay = ramActual;
    }
  }
  results.push({
    label: 'RAM',
    target: highestRam > 0 ? `${highestRam}GB` : '—',
    actual: ramDisplay,
    status: highestRam > 0 ? ramStatus : 'grey',
  });

  // Storage
  let storageStatus: RequirementStatus = 'grey';
  let storageDisplay = 'TBD';
  if (components.storage) {
    const tbMatch = components.storage.match(/(\d+)\s*TB/i);
    const gbMatch = components.storage.match(/(\d+)\s*GB/i);
    let actualGb = 0;
    if (tbMatch) { actualGb = parseInt(tbMatch[1], 10) * 1000; storageDisplay = components.storage; }
    else if (gbMatch) { actualGb = parseInt(gbMatch[1], 10); storageDisplay = components.storage; }

    if (actualGb > 0 && totalStorage > 0) {
      if (actualGb >= totalStorage) storageStatus = 'green';
      else if (actualGb >= totalStorage * 0.75) storageStatus = 'amber';
      else storageStatus = 'red';
    }
  }
  results.push({
    label: 'Storage',
    target: totalStorage > 0 ? `${totalStorage}GB` : '—',
    actual: storageDisplay,
    status: totalStorage > 0 ? storageStatus : 'grey',
  });

  return results;
}

interface Props {
  deviceId: string;
}

export function AggregatedRequirements({ deviceId }: Props) {
  const { games, devices } = useStore();
  const device = devices[deviceId];
  if (!device?.system) return null;

  const assignedGames = Object.values(games).filter((g) => g.systemIds.includes(deviceId));
  const requirements = computeAggregatedRequirements(assignedGames, device.system.components);

  if (requirements.length === 0) return null;

  return (
    <div className="requirements-block">
      <div className="section-label">Minimum Requirements (1440p 60fps)</div>
      <div className="requirements-grid">
        {requirements.map((req) => (
          <div key={req.label} className={`requirement-row status-${req.status}`}>
            <span className="req-label">{req.label}</span>
            <span className="req-target">{req.target}</span>
            <span className="req-actual">{req.actual}</span>
            <span className={`req-indicator ${req.status}`} />
          </div>
        ))}
      </div>
    </div>
  );
}
