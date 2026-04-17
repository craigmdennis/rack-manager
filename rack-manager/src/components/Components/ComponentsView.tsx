import { useMemo } from 'react';
import { DragDropProvider } from '@dnd-kit/react';
import { useStore } from '../../store/store';
import { KanbanColumn } from './KanbanColumn';
import { DeviceSVG } from '../SVG/generator';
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

  // Get systems ordered by rack position (top to bottom = left to right)
  const systemDevices = rack.slots
    .map((slot) => devices[slot.deviceId])
    .filter((d) => d && d.type === 'system');

  // Build column data: components grouped by systemId
  const columnComponents: Record<string, Component[]> = { unassigned: [] };
  for (const device of systemDevices) {
    columnComponents[device.id] = [];
  }
  for (const comp of filteredComponents) {
    if (comp.systemId && columnComponents[comp.systemId]) {
      columnComponents[comp.systemId].push(comp);
    } else {
      columnComponents.unassigned.push(comp);
    }
  }

  // Global cost totals
  const totalCost = allComponents.reduce((sum, c) => sum + (c.priceSek || 0), 0);
  const purchasedCost = allComponents
    .filter((c) => c.owned)
    .reduce((sum, c) => sum + (c.priceSek || 0), 0);
  const unpurchasedCost = totalCost - purchasedCost;

  function handleDragEnd(event: { canceled: boolean; operation: { source: { id: string | number } | null; target: { id: string | number } | null } }) {
    if (event.canceled) return;
    const { source, target } = event.operation;
    if (!source || !target) return;

    const componentId = String(source.id);
    const targetColumnId = String(target.id);
    const newSystemId = targetColumnId === 'unassigned' ? null : targetColumnId;

    moveComponent(componentId, newSystemId);
  }

  return (
    <div className="flex-1 min-h-0 flex flex-col">
      <div className="flex items-center gap-3 mx-5 mt-14 mb-0 shrink-0">
        <span className="text-[10px] uppercase tracking-widest text-text-muted shrink-0">
          {search ? `${filteredComponents.length}/${allComponents.length}` : allComponents.length} Components
        </span>
      </div>
      {totalCost > 0 && (
        <div className="flex gap-4 mx-5 mt-2 mb-3 px-3 py-2.5 bg-bg-secondary rounded-lg text-[11px] shrink-0">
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

      {/* Kanban board */}
      <DragDropProvider onDragEnd={handleDragEnd}>
        <div className="flex-1 min-h-0 overflow-x-auto overflow-y-hidden px-5 pb-5">
          <div className="flex gap-3 h-full">
            {systemDevices.map((device) => {
              const assignedTypes = new Set(
                columnComponents[device.id].map((c) => c.type.toLowerCase())
              );
              const missingTypes = PLACEHOLDER_TYPES.filter(
                (t) => !assignedTypes.has(t.toLowerCase())
              );
              return (
                <div key={device.id} className="flex flex-col shrink-0 w-60">
                  <div className="h-12 mb-1.5 rounded-md overflow-hidden bg-bg-secondary flex items-center justify-center [&_svg]:h-full [&_svg]:w-auto">
                    <DeviceSVG name={device.name} productName={device.productName} uSize={device.uSize} />
                  </div>
                  <KanbanColumn
                    columnId={device.id}
                    title={device.name}
                    status={device.system?.status}
                    components={columnComponents[device.id]}
                    missingTypes={missingTypes}
                    onSelectComponent={selectComponent}
                    onDuplicateComponent={duplicateComponent}
                    onAddComponent={() => startCreatingComponent(device.id)}
                    onAddPlaceholder={(type) => startCreatingComponent(device.id, type)}
                  />
                </div>
              );
            })}
            <div className="flex flex-col shrink-0 w-60">
              <div className="h-12 mb-1.5" />
              <KanbanColumn
                columnId="unassigned"
                title="Unassigned"
                components={columnComponents.unassigned}
                onSelectComponent={selectComponent}
                onDuplicateComponent={duplicateComponent}
                onAddComponent={() => startCreatingComponent()}
              />
            </div>
          </div>
        </div>
      </DragDropProvider>
    </div>
  );
}
