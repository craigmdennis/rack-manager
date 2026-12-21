import { memo } from 'react';
import type { Game } from '../../types';

interface Props {
  game: Game;
  onSelect: (id: string) => void;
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

// Memoised: a synced Steam library holds hundreds of cards, and one edit changes one game.
export const GameCard = memo(function GameCard({ game, onSelect }: Props) {
  const onClick = () => onSelect(game.id);
  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onClick();
    }
  }

  // A plastic disc case seen from the front: dark shell, hinge spine on the left, the cover as a
  // paper insert behind a clear sleeve, and a thumb notch on the opening edge.
  return (
    <div
      className="group relative aspect-[2/3] cursor-pointer rounded-[5px] bg-gradient-to-br from-[#2d2f34] to-[#121316] p-[3px] pl-[11px] shadow-[0_1px_0_rgba(255,255,255,0.12)_inset,0_-1px_0_rgba(0,0,0,0.6)_inset,0_6px_14px_rgba(0,0,0,0.35)] transition-transform duration-200 hover:-translate-y-1 hover:shadow-[0_1px_0_rgba(255,255,255,0.12)_inset,0_-1px_0_rgba(0,0,0,0.6)_inset,0_14px_28px_rgba(0,0,0,0.45)] hover:z-[1] focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2"
      onClick={onClick}
      onKeyDown={handleKeyDown}
      role="button"
      tabIndex={0}
      aria-label={`Edit ${game.name}`}
    >
      {/* Hinge: a groove with a lit edge, running the height of the spine */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-y-[3px] left-[4px] w-[4px] rounded-[1px] bg-gradient-to-r from-black/70 via-[#3d4045] to-black/50" />

      {/* Cover insert behind the sleeve */}
      <div className="relative h-full overflow-hidden rounded-[2px] shadow-[0_0_0_1px_rgba(0,0,0,0.5)]">
        <div
          className="absolute inset-0 bg-cover bg-center after:content-[''] after:absolute after:bottom-0 after:left-0 after:right-0 after:h-[60%] after:bg-gradient-to-t after:from-black/85 after:via-black/40 after:via-50% after:to-transparent after:pointer-events-none"
          style={{ background: game.coverArt ? `url(${game.coverArt}) center/cover` : gameGradient(game.name) }}
        />
        <div className="absolute bottom-0 left-0 right-0 p-2 z-2 leading-none">
          <span className="text-white text-[11px] font-bold drop-shadow-[0_1px_3px_rgba(0,0,0,0.6)]">{game.name}</span>
        </div>
        {/* Sleeve: a diagonal reflection plus a lit left edge where the plastic folds at the spine */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(115deg,rgba(255,255,255,0.22)_0%,rgba(255,255,255,0.06)_18%,transparent_38%,transparent_70%,rgba(255,255,255,0.07)_100%)] shadow-[inset_1px_0_0_rgba(255,255,255,0.25),inset_0_1px_0_rgba(255,255,255,0.15)] transition-opacity group-hover:opacity-70"
        />
      </div>

      {/* Thumb notch on the opening edge */}
      <div aria-hidden="true" className="pointer-events-none absolute right-0 top-1/2 h-7 w-[5px] -translate-y-1/2 rounded-l-full bg-[#0d0e11] shadow-[inset_1px_0_1px_rgba(255,255,255,0.12)]" />
    </div>
  );
});
