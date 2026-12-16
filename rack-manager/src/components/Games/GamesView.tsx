import { useMemo } from 'react';
import { ScrollArea } from 'radix-ui';
import { useStore } from '../../store/store';
import { GameCard } from './GameCard';
import { ViewHeader, headerPrimaryBtn } from '../ViewHeader';

export function GamesView({ search, onSearchChange }: { search: string; onSearchChange: (value: string) => void }) {
  const { games } = useStore();
  const selectGame = useStore((s) => s.selectGame);
  const startCreatingGame = useStore((s) => s.startCreatingGame);
  const gameList = Object.values(games);

  const filtered = useMemo(() => {
    if (!search.trim()) return gameList;
    const q = search.toLowerCase();
    return gameList.filter((g) => g.name.toLowerCase().includes(q));
  }, [gameList, search]);

  return (
    <ScrollArea.Root className="flex-1 min-h-0">
      <ScrollArea.Viewport className="h-full w-full">
        <ViewHeader label={`${search ? `${filtered.length}/${gameList.length}` : gameList.length} Games`} search={search} onSearchChange={onSearchChange} searchPlaceholder="Filter games...">
          <button type="button" className={headerPrimaryBtn} onClick={() => startCreatingGame()}>+ Add Game</button>
        </ViewHeader>
        <div className="px-5 pt-4 pb-20">
          <div className="grid grid-cols-[repeat(auto-fill,minmax(140px,1fr))] gap-4">
            {filtered.map((game) => (
              <GameCard key={game.id} game={game} onClick={() => selectGame(game.id)} />
            ))}
          </div>
        </div>
      </ScrollArea.Viewport>
      <ScrollArea.Scrollbar orientation="vertical" className="flex touch-none select-none p-0.5 transition-colors w-2.5 hover:bg-bg-secondary">
        <ScrollArea.Thumb className="relative flex-1 rounded-full bg-border-primary" />
      </ScrollArea.Scrollbar>
    </ScrollArea.Root>
  );
}
