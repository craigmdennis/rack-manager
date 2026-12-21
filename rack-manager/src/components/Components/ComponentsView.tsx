import { useMemo, useState } from 'react';
import { DragDropProvider } from '@dnd-kit/react';
import { useStore } from '../../store/store';
import { ViewHeader, headerBtn } from '../ViewHeader';
import { SIDE_PANEL_W_PX, SIDE_PANEL_MOTION } from '../SideDrawer';
import { SwimLaneMatrix, type LaneColumn } from './SwimLaneMatrix';
import { UnassignedSlideout } from './UnassignedSlideout';
import { PLACEHOLDER_TYPES } from '../../data/component-placeholders';
import type { Component } from '../../types';

export function ComponentsView({ search, onSearchChange }: { search: string; onSearchChange: (value: string) => void }) {
  const [isUnassignedOpen, setIsUnassignedOpen] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [sessionRowTypes, setSessionRowTypes] = useState<string[]>([]);

  const components = useStore((s) => s.components);
  const devices = useStore((s) => s.devices);
  const selectComponent = useStore((s) => s.selectComponent);
  const startCreatingComponent = useStore((s) => s.startCreatingComponent);
  const duplicateComponent = useStore((s) => s.duplicateComponent);
  const moveComponent = useStore((s) => s.moveComponent);
  const renameComponentType = useStore((s) => s.renameComponentType);
  const removeComponentType = useStore((s) => s.removeComponentType);
  const placeholderRenames = useStore((s) => s.placeholderRenames);

  const allComponents = useMemo(() => Object.values(components), [components]);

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

  const unassignedCount = allComponents.filter(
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
    setDragging(false);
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
    <div className="relative flex-1 min-w-0 min-h-0 flex overflow-hidden">
      <DragDropProvider onDragStart={() => setDragging(true)} onDragEnd={handleDragEnd}>
          {/* The open drawer covers the right edge, so the header and the matrix move clear of it. */}
          <div className={`flex-1 min-w-0 flex flex-col transition-[margin] ${SIDE_PANEL_MOTION}`} style={{ marginRight: isUnassignedOpen ? SIDE_PANEL_W_PX : 0 }}>
            <ViewHeader
              label={`${search ? `${filteredComponents.length}/${allComponents.length}` : allComponents.length} Parts`}
              search={search}
              onSearchChange={onSearchChange}
              searchPlaceholder="Filter by name or type..."
            >
              {totalCost > 0 && (
                <span className="truncate text-[11px] text-text-muted">
                  Total <span className="font-medium text-text-primary">{totalCost.toLocaleString()} SEK</span>
                  {purchasedCost > 0 && <> · Purchased <span className="font-medium text-status-green-text">{purchasedCost.toLocaleString()} SEK</span></>}
                  {unpurchasedCost > 0 && <> · Unpurchased <span className="font-medium text-status-amber-text">{unpurchasedCost.toLocaleString()} SEK</span></>}
                </span>
              )}
              <button type="button" className={headerBtn} aria-pressed={isUnassignedOpen} onClick={() => setIsUnassignedOpen((v) => !v)}>
                Unassigned · {unassignedCount}
              </button>
            </ViewHeader>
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
              deletableTypes={[...extraTypes, ...sessionOnlyTypes]}
              onDeleteRowType={(type) => {
                const count = allComponents.filter((c) => c.type.toLowerCase() === type.toLowerCase()).length;
                if (count > 0 && !confirm(`Delete the "${type}" row and its ${count} ${count === 1 ? 'part' : 'parts'}?`)) return;
                removeComponentType(type);
                setSessionRowTypes((prev) => prev.filter((t) => t.toLowerCase() !== type.toLowerCase()));
              }}
            />
          </div>
          <UnassignedSlideout
            isOpen={isUnassignedOpen}
            armed={dragging}
            components={unassignedComponents}
            rowTypes={rowTypes}
            onSelect={selectComponent}
            onDuplicate={duplicateComponent}
            onClose={() => setIsUnassignedOpen(false)}
          />
      </DragDropProvider>
    </div>
  );
}
