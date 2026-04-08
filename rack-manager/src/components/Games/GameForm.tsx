import { useState } from 'react';
import { useStore } from '../../store/store';
import type { Game } from '../../types';
import '../Rack/RackPanel.css';

interface Props {
  game?: Game;
  onClose: () => void;
}

export function GameForm({ game, onClose }: Props) {
  const { addGame, updateGame, removeGame } = useStore();
  const isEditing = !!game;

  const [name, setName] = useState(game?.name || '');
  const [resolution, setResolution] = useState(game?.resolution || '1440p');
  const [storageGb, setStorageGb] = useState(game?.storageGb?.toString() || '');
  const [coverArt, setCoverArt] = useState(game?.coverArt || '');

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;

    const gameData = {
      name: name.trim(),
      coverArt: coverArt.trim() || null,
      resolution,
      storageGb: storageGb ? parseInt(storageGb, 10) : null,
      steamAppId: game?.steamAppId ?? null,
      requirementsHtml: game?.requirementsHtml ?? null,
    };

    if (isEditing && game) {
      updateGame(game.id, gameData);
    } else {
      const id = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/-+$/, '');
      addGame({
        id: `${id}-${Date.now()}`,
        systemIds: [],
        ...gameData,
      });
    }
    onClose();
  }

  function handleDelete() {
    if (game && confirm(`Remove "${game.name}" from the library?`)) {
      removeGame(game.id);
      onClose();
    }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 420 }}>
        <h3>{isEditing ? 'Edit Game' : 'Add Game'}</h3>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Name</label>
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Cyberpunk 2077" autoFocus />
          </div>
          <div className="form-group">
            <label>Cover Art URL</label>
            <input value={coverArt} onChange={(e) => setCoverArt(e.target.value)} placeholder="https://..." />
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <div className="form-group" style={{ flex: 1 }}>
              <label>Resolution</label>
              <input value={resolution} onChange={(e) => setResolution(e.target.value)} />
            </div>
            <div className="form-group" style={{ flex: 1 }}>
              <label>Storage (GB)</label>
              <input type="number" value={storageGb} onChange={(e) => setStorageGb(e.target.value)} />
            </div>
          </div>

          <div className="form-actions">
            {isEditing && (
              <button type="button" className="btn btn-danger" onClick={handleDelete} style={{ marginRight: 'auto' }}>
                Delete
              </button>
            )}
            <button type="button" className="btn" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary">{isEditing ? 'Save' : 'Add'}</button>
          </div>
        </form>
      </div>
    </div>
  );
}
