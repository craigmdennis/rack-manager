import { useMemo } from 'react';
import { useDroppable } from '@dnd-kit/react';
import type { Component } from '../../types';
import { ComponentCard } from './ComponentCard';
import { CloseIcon } from '../icons';
import { getComponentTypeIcon } from './component-icons';

interface Props {
  isOpen: boolean;
  components: Component[];
  rowTypes: string[];
  onSelect: (id: string) => void;
  onDuplicate: (id: string) => void;
  onClose: () => void;
}

export function UnassignedSlideout({ isOpen, components, rowTypes, onSelect, onDuplicate, onClose }: Props) {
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
    <div
      className={`shrink-0 overflow-hidden transition-[width] duration-200 ease-out ${isOpen ? 'w-[280px]' : 'w-0'}`}
    >
      <div
        ref={ref}
        className={`w-[280px] h-full flex flex-col border-l border-border-primary transition-colors ${isDropTarget ? 'bg-accent/5' : ''}`}
      >
      <div className="flex items-center justify-between px-4 h-[56px] shrink-0 border-b border-border-primary bg-bg-primary">
        <span className="text-sm font-semibold text-text-primary">Unassigned</span>
        <button
          onClick={onClose}
          className="w-5 h-5 flex items-center justify-center rounded text-text-muted hover:text-text-primary transition-colors"
          aria-label="Close unassigned panel"
        >
          <CloseIcon size={14} />
        </button>
      </div>
      <div className="flex-1 overflow-y-auto">
        {components.length > 0 ? (
          <div className="flex flex-col gap-3 p-3">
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
                      <ComponentCard
                        key={comp.id}
                        component={comp}
                        onClick={() => onSelect(comp.id)}
                        onDuplicate={() => onDuplicate(comp.id)}
                      />
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="flex items-center justify-center h-24 text-[11px] text-text-faint">
            No unassigned components
          </div>
        )}
      </div>
      </div>
    </div>
  );
}
