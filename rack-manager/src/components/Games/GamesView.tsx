import { useMemo } from 'react';
import { ScrollArea } from 'radix-ui';
import { useStore } from '../../store/store';
import { GameCard } from './GameCard';

export function GamesView({ search }: { search: string }) {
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
        <div className="px-5 pt-14 pb-20">
          <div className="flex justify-between items-center mb-4">
            <span className="text-[10px] uppercase tracking-widest text-text-muted">
              {search ? `${filtered.length}/${gameList.length}` : gameList.length} Games
            </span>
            <button className="px-4 py-1.5 bg-accent border-none rounded-full text-white text-[11px] font-semibold hover:opacity-90 transition-opacity" onClick={() => startCreatingGame()}>+ Add Game</button>
          </div>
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
