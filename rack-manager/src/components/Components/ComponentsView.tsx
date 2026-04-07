import { useState } from 'react';
import { ScrollArea } from 'radix-ui';
import { useStore } from '../../store/store';
import { ComponentCard } from './ComponentCard';
import { getComponentTypeIcon } from './component-icons';

type OwnershipFilter = 'all' | 'owned' | 'not-owned';

export function ComponentsView() {
  const { components } = useStore();
  const selectComponent = useStore((s) => s.selectComponent);
  const startCreatingComponent = useStore((s) => s.startCreatingComponent);
  const duplicateComponent = useStore((s) => s.duplicateComponent);
  const [ownershipFilter, setOwnershipFilter] = useState<OwnershipFilter>('all');

  const allComponents = Object.values(components);
  const componentList = ownershipFilter === 'all'
    ? allComponents
    : ownershipFilter === 'owned'
      ? allComponents.filter((c) => c.owned)
      : allComponents.filter((c) => !c.owned);

  // Group by type
  const grouped: Record<string, typeof componentList> = {};
  for (const comp of componentList) {
    const type = comp.type || 'Other';
    if (!grouped[type]) grouped[type] = [];
    grouped[type].push(comp);
  }
  const sortedTypes = Object.keys(grouped).sort();

  // Totals (always from full list)
  const totalCost = allComponents.reduce((sum, c) => sum + (c.priceSek || 0), 0);
  const ownedCost = allComponents.filter((c) => c.owned).reduce((sum, c) => sum + (c.priceSek || 0), 0);
  const remaining = totalCost - ownedCost;

  return (
    <ScrollArea.Root className="flex-1 min-h-0">
      <ScrollArea.Viewport className="h-full w-full">
        <div className="p-5 pb-20">
          <div className="flex justify-between items-center mb-3">
            <span className="text-[10px] uppercase tracking-widest text-text-muted">{componentList.length} Components</span>
            <button className="px-4 py-1.5 bg-accent border-none rounded-full text-white text-[11px] font-semibold hover:opacity-90 transition-opacity" onClick={() => startCreatingComponent()}>+ Add Component</button>
          </div>

          {/* Ownership filter */}
          <div className="flex gap-1.5 mb-4" role="radiogroup" aria-label="Filter by ownership">
            {([['all', 'All'], ['owned', 'Owned'], ['not-owned', 'Not Owned']] as const).map(([value, label]) => (
              <button
                key={value}
                role="radio"
                aria-checked={ownershipFilter === value}
                className={`px-3 py-1 rounded-full text-[11px] font-medium transition-colors border ${
                  ownershipFilter === value
                    ? 'bg-accent text-white border-accent'
                    : 'bg-transparent text-text-muted border-border-primary hover:border-accent hover:text-accent'
                }`}
                onClick={() => setOwnershipFilter(value)}
              >{label}</button>
            ))}
          </div>

          {/* Totals bar */}
          {totalCost > 0 && (
            <div className="flex gap-4 mb-5 px-3 py-2.5 bg-bg-secondary rounded-lg text-[11px]">
              <div>
                <span className="text-text-muted">Total </span>
                <span className="text-text-primary font-medium">{totalCost.toLocaleString()} SEK</span>
              </div>
              <div>
                <span className="text-text-muted">Owned </span>
                <span className="text-status-green-text font-medium">{ownedCost.toLocaleString()} SEK</span>
              </div>
              {remaining > 0 && (
                <div>
                  <span className="text-text-muted">Not Owned </span>
                  <span className="text-status-amber-text font-medium">{remaining.toLocaleString()} SEK</span>
                </div>
              )}
            </div>
          )}

          {sortedTypes.map((type) => (
            <div key={type} className="mb-4">
              <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-widest text-text-muted mb-2"><span className="shrink-0">{getComponentTypeIcon(type)}</span>{type}</div>
              <div className="grid grid-cols-[repeat(auto-fill,minmax(190px,1fr))] gap-3">
                {grouped[type].map((comp) => (
                  <ComponentCard key={comp.id} component={comp} onClick={() => selectComponent(comp.id)} onDuplicate={() => duplicateComponent(comp.id)} />
                ))}
              </div>
            </div>
          ))}

          {componentList.length === 0 && allComponents.length === 0 && (
            <p className="text-text-muted text-xs text-center mt-8">No components yet. Add your first component to start tracking hardware.</p>
          )}
          {componentList.length === 0 && allComponents.length > 0 && (
            <p className="text-text-muted text-xs text-center mt-8">No {ownershipFilter === 'owned' ? 'owned' : 'unowned'} components.</p>
          )}
        </div>
      </ScrollArea.Viewport>
      <ScrollArea.Scrollbar orientation="vertical" className="flex touch-none select-none p-0.5 transition-colors w-2.5 hover:bg-bg-secondary">
        <ScrollArea.Thumb className="relative flex-1 rounded-full bg-border-primary" />
      </ScrollArea.Scrollbar>
    </ScrollArea.Root>
  );
}
