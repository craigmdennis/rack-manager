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
      className="flex flex-col gap-1.5 px-3 py-2.5 bg-bg-secondary rounded-lg cursor-pointer transition-colors hover:bg-bg-primary"
      onClick={onClick}
      onKeyDown={handleKeyDown}
      role="button"
      tabIndex={0}
      aria-label={`View ${component.name}`}
    >
      <div className="flex items-center gap-2">
        <span className="text-text-muted shrink-0">{getComponentTypeIcon(component.type)}</span>
        <span className="text-xs font-medium text-text-primary truncate">{component.name}</span>
      </div>
      <div className="flex items-center gap-2 justify-between">
        <span className={`w-2 h-2 rounded-full shrink-0 ${component.owned ? 'bg-green-500' : 'bg-gray-400'}`} title={component.owned ? 'Owned' : 'Not owned'} />
        {component.priceSek !== null ? (
          <span className="text-[10px] text-text-muted">{component.priceSek.toLocaleString()} SEK</span>
        ) : (
          <span className="text-[10px] text-text-muted italic">No price</span>
        )}
      </div>
    </div>
  );
}
