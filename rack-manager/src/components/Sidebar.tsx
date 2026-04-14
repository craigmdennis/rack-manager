import { Tabs } from 'radix-ui';

export function Sidebar() {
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

      {/* Settings */}
      <Tabs.List className="flex flex-col items-center">
        <Tabs.Trigger
          value="settings"
          className="group flex flex-col items-center gap-0.5 p-2 rounded-[10px] w-12 text-sidebar-icon-inactive data-[state=active]:bg-sidebar-active-bg data-[state=active]:text-sidebar-icon-active hover:text-sidebar-icon-active transition-colors"
          aria-label="Settings"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="3" />
            <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.6 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
          </svg>
          <span className="text-[9px] font-medium leading-none">Settings</span>
        </Tabs.Trigger>
      </Tabs.List>
    </div>
  );
}
