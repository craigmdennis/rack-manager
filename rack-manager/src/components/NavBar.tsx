import { useState } from 'react';
import { Tabs } from 'radix-ui';
import { useStore } from '../store/store';

export function NavBar() {
  const { theme, toggleTheme, rack, setTotalU } = useStore();
  const [editingU, setEditingU] = useState(false);
  const [uInput, setUInput] = useState(String(rack.totalU));

  function handleUSubmit() {
    const val = parseInt(uInput, 10);
    if (!isNaN(val) && val >= 1 && val <= 50) {
      setTotalU(val);
    } else {
      setUInput(String(rack.totalU));
    }
    setEditingU(false);
  }

  return (
    <div className="flex items-center justify-between h-11 shrink-0 px-4 bg-bg-card border-b border-border-primary">
      <div className="flex items-center gap-2.5">
        <span className="text-[13px] font-semibold uppercase tracking-wide text-text-primary hidden md:inline">
          Rack Manager
        </span>
        <span className="hidden md:block w-px h-4 bg-border-primary" />
        {editingU ? (
          <form className="flex items-center gap-0.5" onSubmit={(e) => { e.preventDefault(); handleUSubmit(); }}>
            <input
              type="number"
              min="1"
              max="50"
              value={uInput}
              onChange={(e) => setUInput(e.target.value)}
              onBlur={handleUSubmit}
              autoFocus
              className="w-9 px-1 py-0.5 bg-bg-input border border-accent rounded text-text-primary text-xs font-medium text-center outline-none [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none [-moz-appearance:textfield]"
            />
            <span className="text-xs text-text-muted font-medium">U</span>
          </form>
        ) : (
          <span
            className="text-xs text-text-muted font-medium cursor-pointer border-b border-dashed border-text-faint hover:text-accent hover:border-accent"
            onClick={() => { setUInput(String(rack.totalU)); setEditingU(true); }}
          >
            {rack.totalU}U
          </span>
        )}
      </div>

      <div className="flex items-center gap-2">
        <Tabs.List className="flex items-center gap-1">
          <Tabs.Trigger
            value="rack"
            className="text-xs font-medium px-2.5 py-1 rounded text-tab-inactive data-[state=active]:text-text-primary hover:text-text-primary hover:bg-bg-secondary transition-colors"
          >
            Rack
          </Tabs.Trigger>
          <Tabs.Trigger
            value="games"
            className="text-xs font-medium px-2.5 py-1 rounded text-tab-inactive data-[state=active]:text-text-primary hover:text-text-primary hover:bg-bg-secondary transition-colors"
          >
            Games
          </Tabs.Trigger>
        </Tabs.List>

        <button
          className="flex items-center justify-center w-8 h-8 rounded-md bg-transparent text-text-secondary hover:bg-bg-secondary hover:text-text-primary transition-colors border-none"
          onClick={toggleTheme}
          aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
        >
          {theme === 'light' ? (
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="9" cy="9" r="4" />
              <line x1="9" y1="1" x2="9" y2="3" /><line x1="9" y1="15" x2="9" y2="17" />
              <line x1="1" y1="9" x2="3" y2="9" /><line x1="15" y1="9" x2="17" y2="9" />
              <line x1="3.34" y1="3.34" x2="4.75" y2="4.75" /><line x1="13.25" y1="13.25" x2="14.66" y2="14.66" />
              <line x1="3.34" y1="14.66" x2="4.75" y2="13.25" /><line x1="13.25" y1="4.75" x2="14.66" y2="3.34" />
            </svg>
          ) : (
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M16 11.37A7 7 0 1 1 6.63 2a5.5 5.5 0 0 0 9.37 9.37z" />
            </svg>
          )}
        </button>
      </div>
    </div>
  );
}
