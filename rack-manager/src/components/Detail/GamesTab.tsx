import { useState } from 'react';
import { useStore } from '../../store/store';
import { GameCard } from '../Games/GameCard';
import { GameForm } from '../Games/GameForm';
import type { Game } from '../../types';
import '../Games/Games.css';

export function GamesTab() {
  const { games } = useStore();
  const [showForm, setShowForm] = useState(false);
  const [editingGame, setEditingGame] = useState<Game | null>(null);

  const gameList = Object.values(games);

  return (
    <div className="games-shelf">
      <div className="games-header">
        <span className="games-count">{gameList.length} Games</span>
        <button className="add-game-btn" onClick={() => setShowForm(true)}>+ Add Game</button>
      </div>

      <div className="games-grid">
        {gameList.map((game) => (
          <GameCard key={game.id} game={game} onClick={() => setEditingGame(game)} />
        ))}
      </div>

      {showForm && <GameForm onClose={() => setShowForm(false)} />}
      {editingGame && <GameForm game={editingGame} onClose={() => setEditingGame(null)} />}
    </div>
  );
}
