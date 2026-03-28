import { useEffect } from 'react';
import { Tabs } from 'radix-ui';
import { useStore } from '../store/store';
import { NavBar } from './NavBar';
import { RackView } from './Rack/RackView';
import { GamesView } from './Games/GamesView';
import { DetailSheet } from './Detail/DetailSheet';

export function App() {
  const theme = useStore((s) => s.theme);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  return (
    <Tabs.Root defaultValue="rack" className="flex flex-col h-dvh overflow-hidden bg-bg-primary">
      <NavBar />
      <Tabs.Content value="rack" className="flex-1 min-h-0 flex bg-bg-secondary">
        <RackView />
      </Tabs.Content>
      <Tabs.Content value="games" className="flex-1 min-h-0 flex bg-bg-primary">
        <GamesView />
      </Tabs.Content>
      <DetailSheet />
    </Tabs.Root>
  );
}
