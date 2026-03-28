import { useState } from 'react';
import { ScrollArea } from 'radix-ui';
import { useStore } from '../../store/store';
import { GameCard } from './GameCard';
import { GameFormDialog } from './GameFormDialog';
import type { Game } from '../../types';

export function GamesView() {
  const { games } = useStore();
  const [showForm, setShowForm] = useState(false);
  const [editingGame, setEditingGame] = useState<Game | null>(null);
  const gameList = Object.values(games);

  return (
    <ScrollArea.Root className="flex-1 min-h-0">
      <ScrollArea.Viewport className="h-full w-full">
        <div className="p-5 pb-20">
          <div className="flex justify-between items-center mb-4">
            <span className="text-[10px] uppercase tracking-widest text-text-muted">{gameList.length} Games</span>
            <button className="px-4 py-1.5 bg-accent border-none rounded-full text-white text-[11px] font-semibold hover:opacity-90 transition-opacity" onClick={() => setShowForm(true)}>+ Add Game</button>
          </div>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(140px,1fr))] gap-4">
            {gameList.map((game) => (
              <GameCard key={game.id} game={game} onClick={() => setEditingGame(game)} />
            ))}
          </div>
        </div>
      </ScrollArea.Viewport>
      <ScrollArea.Scrollbar orientation="vertical" className="flex touch-none select-none p-0.5 transition-colors w-2.5 hover:bg-bg-secondary">
        <ScrollArea.Thumb className="relative flex-1 rounded-full bg-border-primary" />
      </ScrollArea.Scrollbar>

      <GameFormDialog game={null} open={showForm} onOpenChange={setShowForm} />
      {editingGame && <GameFormDialog game={editingGame} open={true} onOpenChange={(open) => { if (!open) setEditingGame(null); }} />}
    </ScrollArea.Root>
  );
}
