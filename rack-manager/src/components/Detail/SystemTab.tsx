import { useState } from 'react';
import { useStore } from '../../store/store';
import type { Components } from '../../types';
import { AggregatedRequirements } from './AggregatedRequirements';

interface Props {
  deviceId: string;
}

const COMPONENT_LABELS: { key: keyof Components; label: string }[] = [
  { key: 'cpu', label: 'CPU' }, { key: 'gpu', label: 'GPU' }, { key: 'motherboard', label: 'Motherboard' },
  { key: 'ram', label: 'RAM' }, { key: 'psu', label: 'PSU' }, { key: 'cooler', label: 'Cooler' }, { key: 'storage', label: 'Storage' },
];

export function SystemTab({ deviceId }: Props) {
  const { devices, games, updateDevice, unassignGame, assignGame } = useStore();
  const device = devices[deviceId];
  const [editingField, setEditingField] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');
  const [showAssigner, setShowAssigner] = useState(false);

  if (!device?.system) return <div className="flex-1 p-5"><p className="text-text-muted">Select a system to view details.</p></div>;

  const assignedGames = Object.values(games).filter((g) => g.systemIds.includes(deviceId));
  const unassignedGames = Object.values(games).filter((g) => !g.systemIds.includes(deviceId));

  function startEdit(key: string, currentValue: string | null) { setEditingField(key); setEditValue(currentValue || ''); }

  function saveEdit(key: keyof Components) {
    if (!device.system) return;
    const newComponents = { ...device.system.components, [key]: editValue.trim() || null };
    updateDevice(deviceId, { system: { ...device.system, components: newComponents } });
    setEditingField(null);
  }

  return (
    <div className="p-5">
      <AggregatedRequirements deviceId={deviceId} />

      <div className="text-[10px] uppercase tracking-widest text-text-muted mb-2">Components</div>
      <div className="flex flex-col gap-1.5 mb-5">
        {COMPONENT_LABELS.map(({ key, label }) => (
          <div key={key} className="flex justify-between items-center px-3 py-2 bg-bg-secondary rounded-lg cursor-pointer transition-colors hover:bg-bg-primary" role="button" tabIndex={0} aria-label={`Edit ${label}`} onClick={() => startEdit(key, device.system!.components[key])} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); startEdit(key, device.system!.components[key]); } }}>
            <span className="text-text-muted text-[11px] font-medium">{label}</span>
            {editingField === key ? (
              <input className="bg-bg-input border border-accent rounded-md px-2 py-1 text-text-primary text-xs text-right w-[200px] outline-none" value={editValue} onChange={(e) => setEditValue(e.target.value)} onBlur={() => saveEdit(key)} onKeyDown={(e) => { if (e.key === 'Enter') saveEdit(key); if (e.key === 'Escape') setEditingField(null); }} autoFocus onClick={(e) => e.stopPropagation()} />
            ) : (
              <span className={`text-xs ${device.system!.components[key] ? 'text-text-primary' : 'text-text-muted italic'}`}>{device.system!.components[key] || 'TBD'}</span>
            )}
          </div>
        ))}
      </div>

      <div className="text-[10px] uppercase tracking-widest text-text-muted mb-2">Assigned Games</div>
      <div className="flex flex-col gap-1.5 mb-3">
        {assignedGames.length === 0 && <p className="text-text-muted text-xs">No games assigned</p>}
        {assignedGames.map((game) => (
          <div key={game.id} className="flex items-center gap-2.5 px-3 py-2 bg-bg-secondary rounded-lg">
            <div className="w-9 h-12 rounded-md shrink-0 overflow-hidden" style={{ background: game.coverArt ? `url(${game.coverArt}) center/cover` : 'linear-gradient(135deg, #1a0a2e, #0a1a3a, #4a2a0a)' }} />
            <div className="flex-1">
              <div className="text-xs font-semibold">{game.name}</div>
              <div className="text-[10px] text-text-muted">{game.resolution}{game.storageGb ? ` · ${game.storageGb}GB` : ''}</div>
            </div>
            <button className="bg-transparent border-none text-text-faint text-lg px-1 leading-none hover:text-status-red-text transition-colors" aria-label={`Remove ${game.name} from this system`} onClick={() => unassignGame(game.id, deviceId)}>×</button>
          </div>
        ))}
      </div>

      {unassignedGames.length > 0 && (
        <>
          <button className="w-full py-2 bg-transparent border border-dashed border-border-dashed rounded-lg text-text-muted text-[11px] hover:border-accent hover:text-accent transition-colors" aria-expanded={showAssigner} onClick={() => setShowAssigner(!showAssigner)}>+ Assign Game</button>
          {showAssigner && (
            <div className="bg-bg-card border border-border-primary rounded-lg mt-1.5 shadow-md overflow-hidden" role="listbox" aria-label="Available games">
              {unassignedGames.map((game) => (
                <div key={game.id} role="option" tabIndex={0} aria-selected={false} className="px-3 py-2.5 text-xs cursor-pointer border-b border-border-secondary last:border-b-0 hover:bg-bg-secondary hover:text-accent transition-colors" onClick={() => { assignGame(game.id, deviceId); setShowAssigner(false); }} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); assignGame(game.id, deviceId); setShowAssigner(false); } }}>{game.name}</div>
              ))}
            </div>
          )}
        </>
      )}

      {device.system.peripherals.length > 0 && (
        <>
          <div className="text-[10px] uppercase tracking-widest text-text-muted mb-2 mt-5">Peripherals</div>
          <div className="flex flex-col gap-1.5">
            {device.system.peripherals.map((p, i) => (
              <div key={i} className="flex items-center px-3 py-2 bg-bg-secondary rounded-lg"><span className="text-xs text-text-primary">{p}</span></div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
