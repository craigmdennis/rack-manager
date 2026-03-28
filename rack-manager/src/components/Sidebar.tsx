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
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M6 10h2M7 9v2" />
            <circle cx="12" cy="9.5" r="0.7" fill="currentColor" />
            <circle cx="13.5" cy="11" r="0.7" fill="currentColor" />
            <path d="M3.5 7.5a3 3 0 0 1 3-3h7a3 3 0 0 1 3 3v2a5 5 0 0 1-5 5h-3a5 5 0 0 1-5-5z" />
          </svg>
          <span className="text-[9px] font-medium leading-none">Games</span>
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
