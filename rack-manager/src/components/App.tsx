import { useEffect } from 'react';
import { Tabs } from 'radix-ui';
import { useStore } from '../store/store';
import { Sidebar } from './Sidebar';
import { RackView } from './Rack/RackView';
import { GamesView } from './Games/GamesView';
import { DetailSheet } from './Detail/DetailSheet';
import { GameDetailSheet } from './Games/GameDetailSheet';

export function App() {
  const theme = useStore((s) => s.theme);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  return (
    <Tabs.Root defaultValue="rack" className="flex h-dvh overflow-hidden bg-bg-primary">
      <Sidebar />
      <div className="flex-1 min-w-0 flex flex-col">
        <Tabs.Content value="rack" className="flex-1 min-h-0 flex">
          <RackView />
        </Tabs.Content>
        <Tabs.Content value="games" className="flex-1 min-h-0 flex">
          <GamesView />
        </Tabs.Content>
      </div>
      <DetailSheet />
      <GameDetailSheet />
    </Tabs.Root>
  );
}
