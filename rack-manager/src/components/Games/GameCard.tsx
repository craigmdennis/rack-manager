import type { Game } from '../../types';
import './Games.css';

interface Props {
  game: Game;
  onClick: () => void;
}

// Generate a deterministic gradient from game name
function gameGradient(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  const h1 = Math.abs(hash % 360);
  const h2 = (h1 + 40) % 360;
  const h3 = (h1 + 80) % 360;
  return `linear-gradient(135deg, hsl(${h1}, 40%, 15%) 0%, hsl(${h2}, 35%, 18%) 50%, hsl(${h3}, 30%, 12%) 100%)`;
}

export function GameCard({ game, onClick }: Props) {
  return (
    <div className="game-card" onClick={onClick}>
      <div
        className="game-cover"
        style={{
          background: game.coverArt
            ? `url(${game.coverArt}) center/cover`
            : gameGradient(game.name),
        }}
      />
      {game.status !== 'target' && (
        <span className={`game-status-badge status-${game.status}`}>{game.status}</span>
      )}
      <div className="game-card-info">
        <span className="game-title">{game.name}</span>
      </div>
    </div>
  );
}
