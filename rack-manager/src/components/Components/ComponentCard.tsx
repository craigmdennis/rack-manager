import type { Component } from '../../types';
import { getComponentTypeIcon } from './component-icons';

interface Props {
  component: Component;
  onClick: () => void;
  onDuplicate: () => void;
}

export function ComponentCard({ component, onClick, onDuplicate }: Props) {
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
        <span className="text-[10px] uppercase tracking-wide flex-1">{component.type}</span>
        <button
          className="shrink-0 w-5 h-5 flex items-center justify-center rounded text-text-faint hover:text-accent hover:bg-bg-secondary transition-colors"
          aria-label={`Duplicate ${component.name}`}
          onClick={(e) => { e.stopPropagation(); onDuplicate(); }}
        >
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="9" y="9" width="13" height="13" rx="2" />
            <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
          </svg>
        </button>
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
