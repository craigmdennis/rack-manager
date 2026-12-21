import { useState } from 'react';
import { useStore } from '../../store/store';
import { getComponentTypeIcon } from '../Components/component-icons';
import { RemoveIcon } from '../icons';
import { ComponentImage } from '../Components/ComponentImage';
import type { Component } from '../../types';

interface Props {
  deviceId: string;
}

export function SystemTab({ deviceId }: Props) {
  const devices = useStore((s) => s.devices);
  const games = useStore((s) => s.games);
  const components = useStore((s) => s.components);
  const unassignGame = useStore((s) => s.unassignGame);
  const assignGame = useStore((s) => s.assignGame);
  const moveComponent = useStore((s) => s.moveComponent);
  const selectComponent = useStore((s) => s.selectComponent);
  const device = devices[deviceId];
  const [showGameAssigner, setShowGameAssigner] = useState(false);
  const [showComponentAssigner, setShowComponentAssigner] = useState(false);

  if (!device?.system) return <div className="flex-1 p-5"><p className="text-text-muted">Select a system to view details.</p></div>;

  const assignedGames = Object.values(games).filter((g) => g.systemIds.includes(deviceId));
  const unassignedGames = Object.values(games).filter((g) => !g.systemIds.includes(deviceId));

  const assignedComponents = Object.values(components).filter((c) => c.systemId === deviceId);
  const unassignedComponents = Object.values(components).filter((c) => c.systemId !== deviceId);

  // Group assigned components by type
  const groupedComponents: Record<string, typeof assignedComponents> = {};
  for (const comp of assignedComponents) {
    const type = comp.type || 'Other';
    if (!groupedComponents[type]) groupedComponents[type] = [];
    groupedComponents[type].push(comp);
  }
  const sortedTypes = Object.keys(groupedComponents).sort();

  // Totals
  const totalCost = assignedComponents.reduce((sum, c) => sum + (c.priceSek || 0), 0);
  const ownedCost = assignedComponents.filter((c) => c.owned).reduce((sum, c) => sum + (c.priceSek || 0), 0);
  const remaining = totalCost - ownedCost;

  return (
    <div className="p-5">
      {/* Assigned Components */}
      <div className="text-[10px] uppercase tracking-widest text-text-muted mb-2">Components</div>
      {assignedComponents.length === 0 && <p className="text-text-muted text-xs mb-3">No components assigned</p>}
      {assignedComponents.length > 0 && (
        <div className="mb-3 rounded-lg bg-bg-secondary overflow-hidden">
          {sortedTypes.flatMap((type) =>
            groupedComponents[type].map((comp, i) => (
              <ComponentRow
                key={comp.id}
                comp={comp}
                type={type}
                showTypeLabel={i === 0}
                onSelect={() => selectComponent(comp.id)}
                onRemove={() => moveComponent(comp.id, null)}
              />
            )),
          )}
        </div>
      )}

      {/* Totals */}
      {assignedComponents.length > 0 && totalCost > 0 && (
        <div className="flex flex-col gap-1 px-3 py-2.5 bg-bg-secondary rounded-lg mb-4 text-[11px]">
          <div className="flex justify-between">
            <span className="text-text-muted">Total</span>
            <span className="text-text-primary font-medium">{totalCost.toLocaleString()} SEK</span>
          </div>
          <div className="flex justify-between">
            <span className="text-text-muted">Owned</span>
            <span className="text-status-green-text font-medium">{ownedCost.toLocaleString()} SEK</span>
          </div>
          {remaining > 0 && (
            <div className="flex justify-between">
              <span className="text-text-muted">Not Owned</span>
              <span className="text-status-amber-text font-medium">{remaining.toLocaleString()} SEK</span>
            </div>
          )}
        </div>
      )}

      {/* Assign component */}
      {unassignedComponents.length > 0 && (
        <>
          <button className="w-full py-2 mb-5 bg-transparent border border-dashed border-border-dashed rounded-lg text-text-muted text-[11px] hover:border-accent hover:text-accent transition-colors" aria-expanded={showComponentAssigner} onClick={() => setShowComponentAssigner(!showComponentAssigner)}>+ Assign Component</button>
          {showComponentAssigner && (
            <div className="bg-bg-card border border-border-primary rounded-lg mb-5 -mt-4 shadow-md overflow-hidden" role="listbox" aria-label="Available components">
              {unassignedComponents.map((comp) => (
                <div key={comp.id} role="option" tabIndex={0} aria-selected={false} className="px-3 py-2.5 text-xs cursor-pointer border-b border-border-secondary last:border-b-0 hover:bg-bg-secondary hover:text-accent transition-colors flex items-center justify-between" onClick={() => { moveComponent(comp.id, deviceId); setShowComponentAssigner(false); }} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); moveComponent(comp.id, deviceId); setShowComponentAssigner(false); } }}>
                  <span>{comp.name}</span>
                  <span className="text-[10px] text-text-muted">{comp.type}</span>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* Assigned Games */}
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
            <button className="bg-transparent border-none text-text-faint px-1 leading-none hover:text-status-red-text transition-colors" aria-label={`Remove ${game.name} from this system`} onClick={() => unassignGame(game.id, deviceId)}><RemoveIcon /></button>
          </div>
        ))}
      </div>

      {unassignedGames.length > 0 && (
        <>
          <button className="w-full py-2 bg-transparent border border-dashed border-border-dashed rounded-lg text-text-muted text-[11px] hover:border-accent hover:text-accent transition-colors" aria-expanded={showGameAssigner} onClick={() => setShowGameAssigner(!showGameAssigner)}>+ Assign Game</button>
          {showGameAssigner && (
            <div className="bg-bg-card border border-border-primary rounded-lg mt-1.5 shadow-md overflow-hidden" role="listbox" aria-label="Available games">
              {unassignedGames.map((game) => (
                <div key={game.id} role="option" tabIndex={0} aria-selected={false} className="px-3 py-2.5 text-xs cursor-pointer border-b border-border-secondary last:border-b-0 hover:bg-bg-secondary hover:text-accent transition-colors" onClick={() => { assignGame(game.id, deviceId); setShowGameAssigner(false); }} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); assignGame(game.id, deviceId); setShowGameAssigner(false); } }}>{game.name}</div>
              ))}
            </div>
          )}
        </>
      )}

    </div>
  );
}

interface ComponentRowProps {
  comp: Component;
  type: string;
  showTypeLabel: boolean;
  onSelect: () => void;
  onRemove: () => void;
}

function ComponentRow({ comp, type, showTypeLabel, onSelect, onRemove }: ComponentRowProps) {
  return (
    <div
      className="group grid items-center gap-2 px-2.5 py-1.5 text-xs cursor-pointer border-b border-border-secondary last:border-b-0 hover:bg-bg-primary transition-colors"
      style={{ gridTemplateColumns: '72px 28px 1fr auto auto auto' }}
      role="button"
      tabIndex={0}
      onClick={onSelect}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelect(); } }}
    >
      <div className="flex items-center gap-1.5 text-[9px] uppercase tracking-widest text-text-faint min-w-0">
        {showTypeLabel ? (
          <>
            <span className="shrink-0">{getComponentTypeIcon(type)}</span>
            <span className="truncate">{type}</span>
          </>
        ) : null}
      </div>
      <ComponentImage imageUrl={comp.imageUrl} size={28} />
      <span className="text-text-primary truncate">{comp.name}</span>
      <span className="text-[10px] text-text-muted tabular-nums text-right min-w-[4ch]">
        {comp.priceSek !== null ? `${comp.priceSek.toLocaleString()}` : ''}
      </span>
      <span className={`w-2 h-2 rounded-full shrink-0 ${comp.owned ? 'bg-green-500' : 'bg-gray-400'}`} title={comp.owned ? 'Owned' : 'Not owned'} />
      <button
        className="bg-transparent border-none text-text-faint p-0 leading-none opacity-0 group-hover:opacity-100 focus:opacity-100 hover:text-status-red-text transition-opacity shrink-0"
        aria-label={`Remove ${comp.name} from this system`}
        onClick={(e) => { e.stopPropagation(); onRemove(); }}
      ><RemoveIcon /></button>
    </div>
  );
}
