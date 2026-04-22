import { useMemo } from 'react';
import { DragDropProvider } from '@dnd-kit/react';
import { useStore } from '../../store/store';
import { SwimLaneMatrix, type LaneColumn } from './SwimLaneMatrix';
import { PLACEHOLDER_TYPES } from '../../data/component-placeholders';
import type { Component } from '../../types';

export function ComponentsView({ search }: { search: string }) {
  const components = useStore((s) => s.components);
  const devices = useStore((s) => s.devices);
  const rack = useStore((s) => s.rack);
  const selectComponent = useStore((s) => s.selectComponent);
  const startCreatingComponent = useStore((s) => s.startCreatingComponent);
  const duplicateComponent = useStore((s) => s.duplicateComponent);
  const moveComponent = useStore((s) => s.moveComponent);

  const allComponents = Object.values(components);

  const filteredComponents = useMemo(() => {
    if (!search.trim()) return allComponents;
    const q = search.toLowerCase();
    return allComponents.filter(
      (c) => c.name.toLowerCase().includes(q) || c.type.toLowerCase().includes(q),
    );
  }, [allComponents, search]);

  const systemDevices = rack.slots
    .map((slot) => devices[slot.deviceId])
    .filter((d) => d && d.type === 'system');

  const columns: LaneColumn[] = [
    ...systemDevices.map((d) => ({ id: d.id, title: d.name, status: d.system?.status })),
    { id: 'unassigned', title: 'Unassigned' },
  ];

  const extraTypes = Array.from(
    new Set(
      allComponents
        .map((c) => c.type)
        .filter((t) => !PLACEHOLDER_TYPES.some((p) => p.toLowerCase() === t.toLowerCase())),
    ),
  ).sort();
  const rowTypes = [...PLACEHOLDER_TYPES, ...extraTypes];

  const cells: Record<string, Record<string, Component[]>> = {};
  for (const t of rowTypes) cells[t.toLowerCase()] = {};
  for (const comp of filteredComponents) {
    const typeKey = comp.type.toLowerCase();
    if (!cells[typeKey]) cells[typeKey] = {};
    const colId = comp.systemId && devices[comp.systemId] ? comp.systemId : 'unassigned';
    if (!cells[typeKey][colId]) cells[typeKey][colId] = [];
    cells[typeKey][colId].push(comp);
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
      {totalCost > 0 && (
        <div className="absolute top-4 right-5 z-10 flex items-center gap-4 px-3 py-1.5 bg-bg-secondary border border-border-primary rounded-lg text-[11px] shadow-sm">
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

      <DragDropProvider onDragEnd={handleDragEnd}>
        <SwimLaneMatrix
          columns={columns}
          rowTypes={rowTypes}
          cells={cells}
          onSelectComponent={selectComponent}
          onDuplicateComponent={duplicateComponent}
          onAddAtCell={(colId, type) =>
            startCreatingComponent(colId === 'unassigned' ? undefined : colId, type)
          }
        />
      </DragDropProvider>
    </div>
  );
}
