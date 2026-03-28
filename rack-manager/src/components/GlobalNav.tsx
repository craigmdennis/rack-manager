import { useState } from 'react';
import { useStore } from '../store/store';

export function GlobalNav() {
  const { theme, toggleTheme, rack, setTotalU, activeTab, setActiveTab } = useStore();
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
    <nav className="global-nav">
      <div className="global-nav-left">
        <span className="global-nav-title">Rack Manager</span>
        <span className="global-nav-separator" />
        {editingU ? (
          <form className="global-nav-u-edit" onSubmit={(e) => { e.preventDefault(); handleUSubmit(); }}>
            <input
              type="number"
              min="1"
              max="50"
              value={uInput}
              onChange={(e) => setUInput(e.target.value)}
              onBlur={handleUSubmit}
              autoFocus
              className="global-nav-u-input"
            />
            <span className="global-nav-meta">U</span>
          </form>
        ) : (
          <span
            className="global-nav-meta global-nav-meta-clickable"
            onClick={() => { setUInput(String(rack.totalU)); setEditingU(true); }}
          >
            {rack.totalU}U
          </span>
        )}
      </div>
      <div className="global-nav-right">
        <button
          className={`global-nav-link ${activeTab !== 'games' ? 'active' : ''}`}
          onClick={() => setActiveTab('system')}
        >
          Rack
        </button>
        <button
          className={`global-nav-link ${activeTab === 'games' ? 'active' : ''}`}
          onClick={() => setActiveTab('games')}
        >
          Games
        </button>
        <button
          className="theme-toggle"
          onClick={toggleTheme}
          aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
        >
          {theme === 'light' ? (
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="9" cy="9" r="4" />
              <line x1="9" y1="1" x2="9" y2="3" />
              <line x1="9" y1="15" x2="9" y2="17" />
              <line x1="1" y1="9" x2="3" y2="9" />
              <line x1="15" y1="9" x2="17" y2="9" />
              <line x1="3.34" y1="3.34" x2="4.75" y2="4.75" />
              <line x1="13.25" y1="13.25" x2="14.66" y2="14.66" />
              <line x1="3.34" y1="14.66" x2="4.75" y2="13.25" />
              <line x1="13.25" y1="4.75" x2="14.66" y2="3.34" />
            </svg>
          ) : (
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M16 11.37A7 7 0 1 1 6.63 2a5.5 5.5 0 0 0 9.37 9.37z" />
            </svg>
          )}
        </button>
      </div>
    </nav>
  );
}
