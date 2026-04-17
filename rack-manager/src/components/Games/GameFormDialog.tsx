import { useState } from 'react';
import { Dialog } from 'radix-ui';
import { useStore } from '../../store/store';
import type { Game } from '../../types';

interface Props {
  game: Game | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function GameFormDialog({ game, open, onOpenChange }: Props) {
  const { addGame, updateGame, removeGame } = useStore();
  const isEditing = !!game;

  const [name, setName] = useState(game?.name ?? '');
  const [resolution, setResolution] = useState(game?.resolution ?? '1440p');
  const [storageGb, setStorageGb] = useState(game?.storageGb?.toString() ?? '');
  const [coverArt, setCoverArt] = useState(game?.coverArt ?? '');

  // Reset form fields when the target game or open state changes.
  const [prevGame, setPrevGame] = useState(game);
  const [prevOpen, setPrevOpen] = useState(open);
  if (game !== prevGame || open !== prevOpen) {
    setPrevGame(game);
    setPrevOpen(open);
    setName(game?.name ?? '');
    setResolution(game?.resolution ?? '1440p');
    setStorageGb(game?.storageGb?.toString() ?? '');
    setCoverArt(game?.coverArt ?? '');
  }

  const inputCls = "w-full px-2.5 py-2 bg-bg-input border border-border-primary rounded-lg text-text-primary text-[13px] focus:outline-none focus:border-accent";
  const labelCls = "block text-[11px] uppercase tracking-wide text-text-muted mb-1";

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    const gameData = {
      name: name.trim(), coverArt: coverArt.trim() || null, resolution,
      storageGb: storageGb ? parseInt(storageGb, 10) : null,
      steamAppId: game?.steamAppId ?? null,
      requirementsHtml: game?.requirementsHtml ?? null,
    };
    if (isEditing && game) {
      updateGame(game.id, gameData);
    } else {
      const id = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/-+$/, '');
      addGame({ id: `${id}-${Date.now()}`, systemIds: [], ...gameData });
    }
    onOpenChange(false);
  }

  function handleDelete() {
    if (game && confirm(`Remove "${game.name}" from the library?`)) {
      removeGame(game.id);
      onOpenChange(false);
    }
  }

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 bg-black/50 z-[100]" />
        <Dialog.Content className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-bg-card border border-border-primary rounded-2xl p-6 w-[420px] max-w-[calc(100vw-32px)] shadow-md z-[101] max-h-[85vh] overflow-y-auto">
          <Dialog.Title className="mb-4 text-base font-semibold">{isEditing ? 'Edit Game' : 'Add Game'}</Dialog.Title>
          <form onSubmit={handleSubmit}>
            <div className="mb-3"><label htmlFor="game-name" className={labelCls}>Name</label><input id="game-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Cyberpunk 2077" autoFocus className={inputCls} /></div>
            <div className="mb-3"><label htmlFor="game-cover-art" className={labelCls}>Cover Art URL</label><input id="game-cover-art" value={coverArt} onChange={(e) => setCoverArt(e.target.value)} placeholder="https://..." className={inputCls} /></div>
            <div className="flex gap-2">
              <div className="mb-3 flex-1"><label htmlFor="game-resolution" className={labelCls}>Resolution</label><input id="game-resolution" value={resolution} onChange={(e) => setResolution(e.target.value)} className={inputCls} /></div>
              <div className="mb-3 flex-1"><label htmlFor="game-storage" className={labelCls}>Storage (GB)</label><input id="game-storage" type="number" value={storageGb} onChange={(e) => setStorageGb(e.target.value)} className={inputCls} /></div>
            </div>
            <div className="flex gap-2 justify-end mt-4">
              {isEditing && <button type="button" className="px-4 py-2 rounded-full text-xs font-medium border border-status-red-text text-status-red-text hover:bg-status-red-bg mr-auto transition-colors" onClick={handleDelete}>Delete</button>}
              <Dialog.Close asChild><button type="button" className="px-4 py-2 rounded-full text-xs font-medium border border-border-primary bg-button-bg text-button-text hover:border-text-muted transition-colors">Cancel</button></Dialog.Close>
              <button type="submit" className="px-4 py-2 rounded-full text-xs font-medium bg-accent border-none text-white hover:opacity-90 transition-opacity">{isEditing ? 'Save' : 'Add'}</button>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
