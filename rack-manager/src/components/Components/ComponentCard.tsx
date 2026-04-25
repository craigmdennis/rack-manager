import type { Component } from '../../types';
import { useDraggable } from '@dnd-kit/react';
import { CopyIcon } from '../icons';
import { ComponentImage } from './ComponentImage';

interface Props {
  component: Component;
  onClick: () => void;
  onDuplicate: () => void;
}

export function ComponentCard({ component, onClick, onDuplicate }: Props) {
  const { ref, isDragging } = useDraggable({
    id: component.id,
    data: { component },
  });

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onClick();
    }
  }

  return (
    <div
      ref={ref}
      className={`group flex items-center gap-1.5 px-2 py-1.5 bg-bg-card border border-border-primary rounded-md cursor-pointer transition-colors hover:border-accent ${
        isDragging ? 'opacity-50' : ''
      }`}
      onClick={isDragging ? undefined : onClick}
      onKeyDown={handleKeyDown}
      role="button"
      tabIndex={0}
      aria-label={`View ${component.name}`}
    >
      <ComponentImage imageUrl={component.imageUrl} size={28} />
      <div className="flex-1 min-w-0">
        <div className="text-[11px] font-medium text-text-primary leading-tight truncate">
          {component.name}
        </div>
        <div
          className={`text-[10px] leading-tight ${
            component.priceSek === null
              ? 'text-text-faint'
              : component.owned
                ? 'text-status-green-text'
                : 'text-text-muted'
          }`}
        >
          {component.priceSek !== null ? `${component.priceSek.toLocaleString()} SEK` : '—'}
        </div>
      </div>
      <button
        className="shrink-0 w-4 h-4 flex items-center justify-center rounded text-text-faint opacity-0 group-hover:opacity-100 hover:text-accent transition-opacity"
        aria-label={`Duplicate ${component.name}`}
        onClick={(e) => {
          e.stopPropagation();
          onDuplicate();
        }}
      >
        <CopyIcon />
      </button>
    </div>
  );
}
