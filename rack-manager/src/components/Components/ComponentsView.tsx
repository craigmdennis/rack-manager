import { useMemo, useState } from 'react';
import { DragDropProvider } from '@dnd-kit/react';
import { useStore } from '../../store/store';
import { SearchInput } from '../SearchInput';
import { SwimLaneMatrix, type LaneColumn } from './SwimLaneMatrix';
import { UnassignedSlideout } from './UnassignedSlideout';
import { PLACEHOLDER_TYPES } from '../../data/component-placeholders';
import type { Component } from '../../types';

export function ComponentsView({
  search,
  onSearchChange,
  searchPlaceholder,
}: {
  search: string;
  onSearchChange: (value: string) => void;
  searchPlaceholder: string;
}) {
  const [isUnassignedOpen, setIsUnassignedOpen] = useState(false);
  const [sessionRowTypes, setSessionRowTypes] = useState<string[]>([]);

  const components = useStore((s) => s.components);
  const devices = useStore((s) => s.devices);
  const selectComponent = useStore((s) => s.selectComponent);
  const startCreatingComponent = useStore((s) => s.startCreatingComponent);
  const duplicateComponent = useStore((s) => s.duplicateComponent);
  const moveComponent = useStore((s) => s.moveComponent);
  const renameComponentType = useStore((s) => s.renameComponentType);
  const placeholderRenames = useStore((s) => s.placeholderRenames);

  const allComponents = Object.values(components);

  const filteredComponents = useMemo(() => {
    if (!search.trim()) return allComponents;
    const q = search.toLowerCase();
    return allComponents.filter(
      (c) => c.name.toLowerCase().includes(q) || c.type.toLowerCase().includes(q),
    );
  }, [allComponents, search]);

  const systemDevices = Object.values(devices)
    .filter((d) => d.type === 'system')
    .sort((a, b) => (a.startU ?? Infinity) - (b.startU ?? Infinity)); // stored systems last

  const columns: LaneColumn[] = systemDevices.map((d) => ({
    id: d.id,
    title: d.name,
    status: d.system?.status,
  }));

  const unassignedComponents = filteredComponents.filter(
    (c) => !c.systemId || !devices[c.systemId],
  );

  const unassignedCount = Object.values(components).filter(
    (c) => !c.systemId || !devices[c.systemId],
  ).length;

  const placeholders = PLACEHOLDER_TYPES.map(
    (p) => placeholderRenames[p.toLowerCase()] || p,
  );
  const extraTypes = Array.from(
    new Set(
      allComponents
        .map((c) => c.type)
        .filter((t) => !placeholders.some((p) => p.toLowerCase() === t.toLowerCase())),
    ),
  ).sort();
  const baseTypes = [...placeholders, ...extraTypes];
  const sessionOnlyTypes = sessionRowTypes.filter(
    (t) => !baseTypes.some((b) => b.toLowerCase() === t.toLowerCase()),
  );
  const rowTypes = [...baseTypes, ...sessionOnlyTypes];

  const cells: Record<string, Record<string, Component[]>> = {};
  for (const t of rowTypes) cells[t.toLowerCase()] = {};
  for (const comp of filteredComponents) {
    if (!comp.systemId || !devices[comp.systemId]) continue;
    const typeKey = comp.type.toLowerCase();
    if (!cells[typeKey]) cells[typeKey] = {};
    if (!cells[typeKey][comp.systemId]) cells[typeKey][comp.systemId] = [];
    cells[typeKey][comp.systemId].push(comp);
  }
  for (const typeKey of Object.keys(cells)) {
    for (const colId of Object.keys(cells[typeKey])) {
      cells[typeKey][colId].sort((a, b) => a.name.localeCompare(b.name));
    }
  }

  const totalCost = allComponents.reduce((sum, c) => sum + (c.priceSek || 0), 0);
  const purchasedCost = allComponents
    .filter((c) => c.owned)
    .reduce((sum, c) => sum + (c.priceSek || 0), 0);
  const unpurchasedCost = totalCost - purchasedCost;

  function handleDragEnd(event: {
    canceled: boolean;
    operation: {
      source: { id: string | number } | null;
      target: { id: string | number } | null;
    };
  }) {
    if (event.canceled) return;
    const { source, target } = event.operation;
    if (!source || !target) return;

    const componentId = String(source.id);
    const targetId = String(target.id);
    const parts = targetId.split('::');
    if (parts[0] !== 'cell' || parts.length < 2) return;
    const colId = parts[1];
    const newSystemId = colId === 'unassigned' ? null : colId;
    moveComponent(componentId, newSystemId);
  }

  return (
    <div className="flex-1 min-h-0 flex flex-col">
      <DragDropProvider onDragEnd={handleDragEnd}>
        <div className="flex-1 min-h-0 flex">
          <div className="flex-1 min-w-0 flex flex-col">
            <div className="flex items-center gap-3 px-4 h-[56px] shrink-0 border-b border-border-primary bg-bg-primary">
              <SearchInput
                value={search}
                onChange={onSearchChange}
                placeholder={searchPlaceholder}
              />
              <div className="ml-auto flex items-center gap-3">
              {totalCost > 0 && (
                <div className="flex items-center gap-4 px-3 py-1.5 bg-bg-secondary border border-border-primary rounded-lg text-[11px] shadow-sm">
                  <div>
                    <span className="text-text-muted">Total </span>
                    <span className="text-text-primary font-medium">{totalCost.toLocaleString()} SEK</span>
                  </div>
                  {purchasedCost > 0 && (
                    <div>
                      <span className="text-text-muted">Purchased </span>
                      <span className="text-status-green-text font-medium">{purchasedCost.toLocaleString()} SEK</span>
                    </div>
                  )}
                  {unpurchasedCost > 0 && (
                    <div>
                      <span className="text-text-muted">Unpurchased </span>
                      <span className="text-status-amber-text font-medium">{unpurchasedCost.toLocaleString()} SEK</span>
                    </div>
                  )}
                </div>
              )}
              <button
                onClick={() => setIsUnassignedOpen((v) => !v)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-[11px] font-medium shadow-sm transition-colors ${
                  isUnassignedOpen
                    ? 'bg-accent/10 border-accent text-accent'
                    : unassignedCount > 0
                      ? 'bg-bg-secondary border-border-primary text-text-primary hover:border-accent hover:text-accent'
                      : 'bg-bg-secondary border-border-primary text-text-faint hover:border-border-secondary'
                }`}
              >
                Unassigned{unassignedCount > 0 ? ` (${unassignedCount})` : ''}
              </button>
              </div>
            </div>
            <SwimLaneMatrix
              columns={columns}
              rowTypes={rowTypes}
              cells={cells}
              onSelectComponent={selectComponent}
              onDuplicateComponent={duplicateComponent}
              onAddAtCell={(colId, type) => startCreatingComponent(colId, type)}
              onAddRowType={(type) =>
                setSessionRowTypes((prev) =>
                  prev.some((t) => t.toLowerCase() === type.toLowerCase())
                    ? prev
                    : [...prev, type],
                )
              }
              onRenameRowType={(oldType, newType) => {
                renameComponentType(oldType, newType);
                setSessionRowTypes((prev) =>
                  prev.map((t) => (t.toLowerCase() === oldType.toLowerCase() ? newType : t)),
                );
              }}
            />
          </div>
          <UnassignedSlideout
            isOpen={isUnassignedOpen}
            components={unassignedComponents}
            rowTypes={rowTypes}
            onSelect={selectComponent}
            onDuplicate={duplicateComponent}
            onClose={() => setIsUnassignedOpen(false)}
          />
        </div>
      </DragDropProvider>
    </div>
  );
}
