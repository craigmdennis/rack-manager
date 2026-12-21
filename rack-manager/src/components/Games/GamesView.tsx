import { useMemo } from 'react';
import { useStore } from '../../store/store';
import { GameCard } from './GameCard';
import { ScrollPane } from '../ScrollPane';
import { ViewHeader, headerPrimaryBtn } from '../ViewHeader';

export function GamesView({ search, onSearchChange }: { search: string; onSearchChange: (value: string) => void }) {
  const games = useStore((s) => s.games);
  const selectGame = useStore((s) => s.selectGame);
  const startCreatingGame = useStore((s) => s.startCreatingGame);
  const total = Object.keys(games).length;

  const filtered = useMemo(() => {
    const all = Object.values(games);
    if (!search.trim()) return all;
    const q = search.toLowerCase();
    return all.filter((g) => g.name.toLowerCase().includes(q));
  }, [games, search]);

  return (
    <ScrollPane>
      <ViewHeader label={`${search ? `${filtered.length}/${total}` : total} Games`} search={search} onSearchChange={onSearchChange} searchPlaceholder="Filter games...">
        <button type="button" className={headerPrimaryBtn} onClick={() => startCreatingGame()}>+ Add Game</button>
      </ViewHeader>
      <div className="px-5 pt-4 pb-20">
        <div className="grid grid-cols-[repeat(auto-fill,minmax(140px,1fr))] gap-4">
          {filtered.map((game) => (
            <GameCard key={game.id} game={game} onSelect={selectGame} />
          ))}
        </div>
      </div>
    </ScrollPane>
  );
}
