import type { Component } from '../../types';
import { getComponentTypeIcon } from './component-icons';

interface Props {
  component: Component;
  onClick: () => void;
}

export function ComponentCard({ component, onClick }: Props) {
  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onClick();
    }
  }

  return (
    <div
      className="flex items-center gap-3 px-3 py-2.5 bg-bg-secondary rounded-lg cursor-pointer transition-colors hover:bg-bg-primary"
      onClick={onClick}
      onKeyDown={handleKeyDown}
      role="button"
      tabIndex={0}
      aria-label={`View ${component.name}`}
    >
      <span className={`w-2 h-2 rounded-full shrink-0 ${component.owned ? 'bg-green-500' : 'bg-gray-400'}`} />
      <span className="text-text-muted shrink-0">{getComponentTypeIcon(component.type)}</span>
      <div className="flex-1 min-w-0">
        <div className="text-xs font-medium text-text-primary truncate">{component.name}</div>
        <div className="text-[10px] text-text-muted">{component.type}</div>
      </div>
      {component.priceSek !== null && (
        <span className="text-[11px] text-text-muted shrink-0">{component.priceSek.toLocaleString()} SEK</span>
      )}
    </div>
  );
}
