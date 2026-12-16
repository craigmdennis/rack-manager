import { useCallback, useEffect, useState, useRef } from 'react';
import { useHashRoute, VIEW_IDS, type ViewId } from '../hooks/useHashRoute';
import { Tabs } from 'radix-ui';
import { useStore } from '../store/store';
import { Sidebar } from './Sidebar';
import { SearchInput } from './SearchInput';
import { RackView } from './Rack/RackView';
import { GamesView } from './Games/GamesView';
import { DetailSheet } from './Detail/DetailSheet';
import { GameDetailSheet } from './Games/GameDetailSheet';
import { ComponentsView } from './Components/ComponentsView';
import { ComponentDetailSheet } from './Components/ComponentDetailSheet';
import { SettingsView } from './Settings/SettingsView';
import { DevicesView } from './Devices/DevicesView';

const SEARCH_PLACEHOLDERS: Record<ViewId, string> = {
  rack: 'Filter devices...',
  games: 'Filter games...',
  components: 'Filter by name or type...',
  devices: 'Filter devices...',
  settings: '',
};

export function App() {
  const theme = useStore((s) => s.theme);
  const selectDevice = useStore((s) => s.selectDevice);
  const selectGame = useStore((s) => s.selectGame);
  const selectComponent = useStore((s) => s.selectComponent);
  const [view, setView] = useHashRoute();
  const prevViewRef = useRef<ViewId>(view);
  const [suppressAnimation, setSuppressAnimation] = useState(false);
  const [searchByTab, setSearchByTab] = useState<Record<ViewId, string>>({
    rack: '',
    games: '',
    components: '',
    devices: '',
    settings: '',
  });

  const search = searchByTab[view];
  const setSearch = useCallback(
    (value: string) => setSearchByTab((prev) => ({ ...prev, [view]: value })),
    [view],
  );

  const stopCreating = useStore((s) => s.stopCreating);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        selectDevice(null);
        selectGame(null);
        selectComponent(null);
        stopCreating();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectDevice, selectGame, selectComponent, stopCreating]);

  function handleViewChange(value: string) {
    const next = (VIEW_IDS as readonly string[]).includes(value) ? (value as ViewId) : 'rack';
    if (next === prevViewRef.current) return;
    prevViewRef.current = next;
    // Suppress panel animation and instantly hide
    setSuppressAnimation(true);
    selectDevice(null);
    selectGame(null);
    selectComponent(null);
    setView(next);
    // Re-enable animation after panels have closed
    requestAnimationFrame(() => setSuppressAnimation(false));
  }

  return (
    <Tabs.Root value={view} onValueChange={handleViewChange} className="flex h-dvh overflow-hidden bg-bg-primary">
      <Sidebar />
      <div className="flex-1 min-w-0 flex flex-col relative">
        {(view === 'games' || view === 'devices') && (
          <div className="absolute top-4 left-5 z-10">
            <SearchInput
              value={search}
              onChange={setSearch}
              placeholder={SEARCH_PLACEHOLDERS[view]}
            />
          </div>
        )}
        <Tabs.Content value="rack" className="flex-1 min-h-0 flex">
          <RackView search={search} />
        </Tabs.Content>
        <Tabs.Content value="games" className="flex-1 min-h-0 flex">
          <GamesView search={search} />
        </Tabs.Content>
        <Tabs.Content value="components" className="flex-1 min-h-0 flex">
          <ComponentsView
            search={search}
            onSearchChange={setSearch}
            searchPlaceholder={SEARCH_PLACEHOLDERS.components}
          />
        </Tabs.Content>
        <Tabs.Content value="devices" className="flex-1 min-h-0 flex">
          <DevicesView search={search} />
        </Tabs.Content>
        <Tabs.Content value="settings" className="flex-1 min-h-0 flex">
          <SettingsView />
        </Tabs.Content>
      </div>
      <DetailSheet suppressAnimation={suppressAnimation} />
      <GameDetailSheet suppressAnimation={suppressAnimation} />
      <ComponentDetailSheet suppressAnimation={suppressAnimation} />
    </Tabs.Root>
  );
}
