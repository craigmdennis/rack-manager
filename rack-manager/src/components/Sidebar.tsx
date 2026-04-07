import { Tabs } from 'radix-ui';
import { useStore } from '../store/store';

export function Sidebar() {
  const { theme, toggleTheme } = useStore();

  return (
    <div className="w-[60px] shrink-0 bg-sidebar-bg border-r border-sidebar-border flex flex-col items-center py-4 gap-1">
      {/* Logo */}
      <div className="w-8 h-8 bg-accent rounded-[10px] flex items-center justify-center mb-4">
        <svg width="16" height="16" viewBox="0 0 16 16" fill="white">
          <path d="M4 14V2h5a3.5 3.5 0 0 1 .5 6.96L13 14h-2.8l-3.1-4.8H6.5V14H4Zm2.5-7h2.3a1.5 1.5 0 0 0 0-3H6.5v3Z" />
        </svg>
      </div>

      {/* Navigation */}
      <Tabs.List className="flex flex-col items-center gap-1">
        <Tabs.Trigger
          value="rack"
          className="group flex flex-col items-center gap-0.5 p-2 rounded-[10px] w-12 text-sidebar-icon-inactive data-[state=active]:bg-sidebar-active-bg data-[state=active]:text-sidebar-icon-active hover:text-sidebar-icon-active transition-colors"
        >
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
            <rect x="4" y="2" width="12" height="16" rx="2" />
            <line x1="7" y1="6" x2="13" y2="6" />
            <line x1="7" y1="10" x2="13" y2="10" />
            <line x1="7" y1="14" x2="13" y2="14" />
          </svg>
          <span className="text-[9px] font-semibold leading-none">Rack</span>
        </Tabs.Trigger>

        <Tabs.Trigger
          value="games"
          className="group flex flex-col items-center gap-0.5 p-2 rounded-[10px] w-12 text-sidebar-icon-inactive data-[state=active]:bg-sidebar-active-bg data-[state=active]:text-sidebar-icon-active hover:text-sidebar-icon-active transition-colors"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M7.5 4.5C5.5 5 4 6.5 3 9c-1 2.5-1.5 5.5-1 7.5.4 1.5 1.5 2.5 3 2 1.2-.4 2-1.5 3-3.5l1.5-3h5l1.5 3c1 2 1.8 3.1 3 3.5 1.5.5 2.6-.5 3-2 .5-2 0-5-1-7.5-1-2.5-2.5-4-4.5-4.5C14.5 4 13 4 12 4s-2.5 0-4.5.5Z" />
            <circle cx="8.5" cy="10" r="1.5" />
            <circle cx="15.5" cy="10" r="1.5" />
          </svg>
          <span className="text-[9px] font-medium leading-none">Games</span>
        </Tabs.Trigger>

        <Tabs.Trigger
          value="components"
          className="group flex flex-col items-center gap-0.5 p-2 rounded-[10px] w-12 text-sidebar-icon-inactive data-[state=active]:bg-sidebar-active-bg data-[state=active]:text-sidebar-icon-active hover:text-sidebar-icon-active transition-colors"
        >
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
            <rect x="5" y="5" width="10" height="10" rx="1" />
            <line x1="8" y1="2" x2="8" y2="5" />
            <line x1="12" y1="2" x2="12" y2="5" />
            <line x1="8" y1="15" x2="8" y2="18" />
            <line x1="12" y1="15" x2="12" y2="18" />
            <line x1="2" y1="8" x2="5" y2="8" />
            <line x1="2" y1="12" x2="5" y2="12" />
            <line x1="15" y1="8" x2="18" y2="8" />
            <line x1="15" y1="12" x2="18" y2="12" />
          </svg>
          <span className="text-[9px] font-medium leading-none">Parts</span>
        </Tabs.Trigger>
      </Tabs.List>

      {/* Spacer */}
      <div className="flex-1" />

      {/* Theme toggle */}
      <button
        className="flex items-center justify-center w-10 h-10 rounded-[10px] text-sidebar-icon-inactive hover:text-sidebar-icon-active hover:bg-sidebar-active-bg transition-colors"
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
  );
}
