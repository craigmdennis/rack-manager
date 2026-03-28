import type { Game } from '../../types';

interface Props {
  game: Game;
  onClick: () => void;
}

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
  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onClick();
    }
  }

  return (
    <div
      className="relative aspect-[2/3] rounded-xl overflow-hidden cursor-pointer transition-transform duration-200 hover:scale-105 hover:shadow-[0_8px_24px_rgba(0,0,0,0.4)] hover:z-[1]"
      onClick={onClick}
      onKeyDown={handleKeyDown}
      role="button"
      tabIndex={0}
      aria-label={`Edit ${game.name}`}
    >
      <div
        className="absolute inset-0 bg-cover bg-center after:content-[''] after:absolute after:bottom-0 after:left-0 after:right-0 after:h-[60%] after:bg-gradient-to-t after:from-black/85 after:via-black/40 after:via-50% after:to-transparent after:pointer-events-none"
        style={{ background: game.coverArt ? `url(${game.coverArt}) center/cover` : gameGradient(game.name) }}
      />
      {game.status !== 'target' && (
        <span className={`absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded text-[10px] font-semibold uppercase tracking-wide z-[2] backdrop-blur-sm text-white ${
          game.status === 'playable' ? 'bg-green-500/80' :
          game.status === 'playing' ? 'bg-blue-500/80' :
          'bg-gray-500/70'
        }`}>
          {game.status}
        </span>
      )}
      <div className="absolute bottom-0 left-0 right-0 p-2 z-[2]">
        <span className="text-white text-[11px] font-bold leading-[1.15] drop-shadow-[0_1px_3px_rgba(0,0,0,0.6)]">{game.name}</span>
      </div>
    </div>
  );
}
