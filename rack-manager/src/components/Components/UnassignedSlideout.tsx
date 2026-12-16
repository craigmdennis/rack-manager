import { useMemo } from 'react';
import { useDroppable } from '@dnd-kit/react';
import type { Component } from '../../types';
import { ComponentCard } from './ComponentCard';
import { SideDrawer } from '../SideDrawer';
import { getComponentTypeIcon } from './component-icons';

interface Props {
  isOpen: boolean;
  /** A part is being dragged. */
  armed: boolean;
  components: Component[];
  rowTypes: string[];
  onSelect: (id: string) => void;
  onDuplicate: (id: string) => void;
  onClose: () => void;
}

export function UnassignedSlideout({ isOpen, armed, components, rowTypes, onSelect, onDuplicate, onClose }: Props) {
  const { ref, isDropTarget } = useDroppable({ id: 'cell::unassigned', type: 'cell' });

  const byType = useMemo(() => {
    const map: Record<string, Component[]> = {};
    for (const type of rowTypes) map[type.toLowerCase()] = [];
    for (const comp of components) {
      const key = comp.type.toLowerCase();
      if (!map[key]) map[key] = [];
      map[key].push(comp);
    }
    for (const key of Object.keys(map)) {
      map[key].sort((a, b) => a.name.localeCompare(b.name));
    }
    return map;
  }, [components, rowTypes]);

  return (
    <SideDrawer ref={ref} open={isOpen} onClose={onClose} title="Unassigned" count={components.length} armed={armed} highlighted={isDropTarget} dropHint="Drag a part here to unassign it">
      {components.length === 0 ? (
        <p className="text-[11px] text-text-muted">No unassigned parts. Drag a part here to unassign it.</p>
      ) : (
        <div className="flex flex-col gap-3">
          {rowTypes.map((type) => {
            const cards = byType[type.toLowerCase()] ?? [];
            if (cards.length === 0) return null;
            return (
              <div key={type}>
                <div className="flex items-center gap-1.5 mb-1 text-text-muted">
                  <span className="shrink-0">{getComponentTypeIcon(type)}</span>
                  <span className="text-[10px] uppercase tracking-wide">{type}</span>
                </div>
                <div className="flex flex-col gap-1">
                  {cards.map((comp) => (
                    <ComponentCard key={comp.id} component={comp} onClick={() => onSelect(comp.id)} onDuplicate={() => onDuplicate(comp.id)} />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </SideDrawer>
  );
}
