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
      className="flex flex-col gap-2 px-4 py-3.5 bg-bg-card border border-border-primary rounded-xl cursor-pointer transition-all hover:border-accent hover:shadow-sm"
      onClick={onClick}
      onKeyDown={handleKeyDown}
      role="button"
      tabIndex={0}
      aria-label={`View ${component.name}`}
    >
      <div className="flex items-center gap-2 text-text-muted">
        <span className="shrink-0">{getComponentTypeIcon(component.type)}</span>
        <span className="text-[10px] uppercase tracking-wide">{component.type}</span>
      </div>
      <div className="text-sm font-medium text-text-primary leading-snug">{component.name}</div>
      <div className="flex items-center gap-2 justify-between pt-0.5">
        <div className="flex items-center gap-1.5">
          <span className={`w-2 h-2 rounded-full shrink-0 ${component.owned ? 'bg-green-500' : 'bg-gray-400'}`} />
          <span className={`text-[10px] font-medium ${component.owned ? 'text-status-green-text' : 'text-text-faint'}`}>{component.owned ? 'Owned' : 'Not owned'}</span>
        </div>
        {component.priceSek !== null && (
          <span className="text-[11px] text-text-secondary font-medium">{component.priceSek.toLocaleString()} SEK</span>
        )}
      </div>
    </div>
  );
}
