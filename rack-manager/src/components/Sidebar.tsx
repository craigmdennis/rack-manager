import { Tabs } from 'radix-ui';
import { useStore } from '../store/store';
import {
  LogoIcon,
  RackIcon,
  GamesIcon,
  ComponentsIcon,
  DevicesIcon,
  SunIcon,
  MoonIcon,
  SettingsIcon,
} from './icons';

export function Sidebar() {
  const { theme, toggleTheme } = useStore();

  return (
    <div className="w-[60px] shrink-0 bg-sidebar-bg border-r border-sidebar-border flex flex-col items-center py-4 gap-1">
      {/* Logo */}
      <div className="w-8 h-8 bg-accent rounded-[10px] flex items-center justify-center mb-4">
        <LogoIcon />
      </div>

      {/* Navigation */}
      <Tabs.List className="flex flex-col items-center gap-1">
        <Tabs.Trigger
          value="rack"
          className="group flex flex-col items-center gap-0.5 p-2 rounded-[10px] w-12 text-sidebar-icon-inactive data-[state=active]:bg-sidebar-active-bg data-[state=active]:text-sidebar-icon-active hover:text-sidebar-icon-active transition-colors"
        >
          <RackIcon />
          <span className="text-[9px] font-semibold leading-none">Rack</span>
        </Tabs.Trigger>

        <Tabs.Trigger
          value="games"
          className="group flex flex-col items-center gap-0.5 p-2 rounded-[10px] w-12 text-sidebar-icon-inactive data-[state=active]:bg-sidebar-active-bg data-[state=active]:text-sidebar-icon-active hover:text-sidebar-icon-active transition-colors"
        >
          <GamesIcon />
          <span className="text-[9px] font-medium leading-none">Games</span>
        </Tabs.Trigger>

        <Tabs.Trigger
          value="components"
          className="group flex flex-col items-center gap-0.5 p-2 rounded-[10px] w-12 text-sidebar-icon-inactive data-[state=active]:bg-sidebar-active-bg data-[state=active]:text-sidebar-icon-active hover:text-sidebar-icon-active transition-colors"
        >
          <ComponentsIcon />
          <span className="text-[9px] font-medium leading-none">Parts</span>
        </Tabs.Trigger>

        <Tabs.Trigger
          value="devices"
          className="group flex flex-col items-center gap-0.5 p-2 rounded-[10px] w-12 text-sidebar-icon-inactive data-[state=active]:bg-sidebar-active-bg data-[state=active]:text-sidebar-icon-active hover:text-sidebar-icon-active transition-colors"
        >
          <DevicesIcon />
          <span className="text-[9px] font-medium leading-none">Devices</span>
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
        {theme === 'light' ? <SunIcon /> : <MoonIcon />}
      </button>

      {/* Settings */}
      <Tabs.List className="flex flex-col items-center">
        <Tabs.Trigger
          value="settings"
          className="group flex flex-col items-center gap-0.5 p-2 rounded-[10px] w-12 text-sidebar-icon-inactive data-[state=active]:bg-sidebar-active-bg data-[state=active]:text-sidebar-icon-active hover:text-sidebar-icon-active transition-colors"
          aria-label="Settings"
        >
          <SettingsIcon />
          <span className="text-[9px] font-medium leading-none">Settings</span>
        </Tabs.Trigger>
      </Tabs.List>
    </div>
  );
}
