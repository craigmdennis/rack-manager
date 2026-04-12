import { useDroppable } from '@dnd-kit/react';
import type { Component, SystemStatus } from '../../types';
import { ComponentCard } from './ComponentCard';
import { getComponentTypeIcon } from './component-icons';

interface Props {
  columnId: string;
  title: string;
  status?: SystemStatus;
  components: Component[];
  missingTypes?: string[];
  onSelectComponent: (id: string) => void;
  onDuplicateComponent: (id: string) => void;
  onAddComponent: () => void;
  onAddPlaceholder?: (type: string) => void;
}

export function KanbanColumn({
  columnId,
  title,
  status,
  components,
  missingTypes,
  onSelectComponent,
  onDuplicateComponent,
  onAddComponent,
  onAddPlaceholder,
}: Props) {
  const { ref, isDropTarget } = useDroppable({
    id: columnId,
    type: 'column',
  });

  // Group components by type
  const grouped: Record<string, Component[]> = {};
  for (const comp of components) {
    const type = comp.type || 'Other';
    if (!grouped[type]) grouped[type] = [];
    grouped[type].push(comp);
  }
  const sortedTypes = Object.keys(grouped).sort();

  // Sort components alphabetically within each type
  for (const type of sortedTypes) {
    grouped[type].sort((a, b) => a.name.localeCompare(b.name));
  }

  // Cost calculations
  const totalCost = components.reduce((sum, c) => sum + (c.priceSek || 0), 0);
  const purchasedCost = components
    .filter((c) => c.owned)
    .reduce((sum, c) => sum + (c.priceSek || 0), 0);
  const unpurchasedCost = totalCost - purchasedCost;

  const statusClass = status === 'active'
    ? 'bg-status-green-bg text-status-green-text'
    : status === 'planning'
      ? 'bg-status-amber-bg text-status-amber-text'
      : status === 'retired'
        ? 'bg-status-grey-bg text-status-grey-text'
        : '';

  return (
    <div
      ref={ref}
      className={`flex flex-col flex-1 min-h-0 bg-bg-secondary rounded-xl border transition-colors ${
        isDropTarget ? 'border-accent' : 'border-border-secondary'
      }`}
    >
      {/* Header — fixed height so card lists align across columns */}
      <div className="px-3 pt-3 pb-2 space-y-1.5 h-[100px] shrink-0">
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold text-text-primary truncate">{title}</span>
          {status && (
            <span className={`px-1.5 py-0.5 rounded-full text-[9px] font-medium shrink-0 ${statusClass}`}>
              {status}
            </span>
          )}
          <span className="text-[10px] text-text-faint ml-auto shrink-0">{components.length}</span>
        </div>
        {totalCost > 0 && (
          <div className="flex flex-col gap-0.5 text-[10px]">
            <div className="flex justify-between">
              <span className="text-text-muted">Total</span>
              <span className="text-text-primary font-medium">{totalCost.toLocaleString()} SEK</span>
            </div>
            {purchasedCost > 0 && (
              <div className="flex justify-between">
                <span className="text-text-muted">Purchased</span>
                <span className="text-status-green-text font-medium">{purchasedCost.toLocaleString()} SEK</span>
              </div>
            )}
            {unpurchasedCost > 0 && (
              <div className="flex justify-between">
                <span className="text-text-muted">Unpurchased</span>
                <span className="text-status-amber-text font-medium">{unpurchasedCost.toLocaleString()} SEK</span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Card list */}
      <div className="flex-1 overflow-y-auto px-2 pb-2 space-y-1.5 min-h-[100px]">
        {sortedTypes.map((type) =>
          grouped[type].map((comp) => (
            <ComponentCard
              key={comp.id}
              component={comp}
              onClick={() => onSelectComponent(comp.id)}
              onDuplicate={() => onDuplicateComponent(comp.id)}
            />
          ))
        )}
        {missingTypes && missingTypes.length > 0 && missingTypes.map((type) => (
          <button
            key={`placeholder-${type}`}
            type="button"
            className="flex items-center gap-2 w-full px-4 py-3 border border-dashed border-border-dashed rounded-xl text-text-faint hover:border-accent hover:text-accent transition-colors cursor-pointer text-left"
            onClick={() => onAddPlaceholder?.(type)}
          >
            <span className="shrink-0 opacity-50">{getComponentTypeIcon(type)}</span>
            <span className="text-[11px]">{type}</span>
          </button>
        ))}
        {components.length === 0 && (!missingTypes || missingTypes.length === 0) && (
          <div className="flex items-center justify-center h-full text-[11px] text-text-faint">
            No components
          </div>
        )}
      </div>

      {/* Add button */}
      <div className="px-2 pb-2">
        <button
          className="w-full py-2 bg-transparent border border-dashed border-border-dashed rounded-lg text-text-muted text-[11px] hover:border-accent hover:text-accent transition-colors"
          onClick={onAddComponent}
        >
          + Add Component
        </button>
      </div>
    </div>
  );
}
