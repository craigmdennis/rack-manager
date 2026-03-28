import { useState } from 'react';
import { useStore } from '../../store/store';
import type { Game, GameStatus } from '../../types';
import '../Rack/RackPanel.css';

interface Props {
  game?: Game;
  onClose: () => void;
}

export function GameForm({ game, onClose }: Props) {
  const { addGame, updateGame, removeGame } = useStore();
  const isEditing = !!game;

  const [name, setName] = useState(game?.name || '');
  const [status, setStatus] = useState<GameStatus>(game?.status || 'target');
  const [resolution, setResolution] = useState(game?.resolution || '1440p');
  const [storageGb, setStorageGb] = useState(game?.storageGb?.toString() || '');
  const [coverArt, setCoverArt] = useState(game?.coverArt || '');
  const [minGpu, setMinGpu] = useState(game?.requirements.minGpu || '');
  const [recGpu, setRecGpu] = useState(game?.requirements.recGpu || '');
  const [minCpu, setMinCpu] = useState(game?.requirements.minCpu || '');
  const [recCpu, setRecCpu] = useState(game?.requirements.recCpu || '');
  const [minRam, setMinRam] = useState(game?.requirements.minRam?.toString() || '');
  const [recRam, setRecRam] = useState(game?.requirements.recRam?.toString() || '');

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;

    const gameData = {
      name: name.trim(),
      coverArt: coverArt.trim() || null,
      status,
      resolution,
      storageGb: storageGb ? parseInt(storageGb, 10) : null,
      requirements: {
        minGpu,
        recGpu,
        minCpu,
        recCpu,
        minRam: minRam ? parseInt(minRam, 10) : 0,
        recRam: recRam ? parseInt(recRam, 10) : 0,
      },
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
            <label>Status</label>
            <select value={status} onChange={(e) => setStatus(e.target.value as GameStatus)}>
              <option value="target">Target</option>
              <option value="playable">Playable</option>
              <option value="playing">Playing</option>
              <option value="completed">Completed</option>
            </select>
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

          <div className="section-label" style={{ marginTop: 8, marginBottom: 8 }}>Requirements</div>
          <div style={{ display: 'flex', gap: 8 }}>
            <div className="form-group" style={{ flex: 1 }}>
              <label>Min GPU</label>
              <input value={minGpu} onChange={(e) => setMinGpu(e.target.value)} placeholder="GTX 1060" />
            </div>
            <div className="form-group" style={{ flex: 1 }}>
              <label>Rec GPU</label>
              <input value={recGpu} onChange={(e) => setRecGpu(e.target.value)} placeholder="RTX 2060 Super" />
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <div className="form-group" style={{ flex: 1 }}>
              <label>Min CPU</label>
              <input value={minCpu} onChange={(e) => setMinCpu(e.target.value)} placeholder="Intel i5-6600" />
            </div>
            <div className="form-group" style={{ flex: 1 }}>
              <label>Rec CPU</label>
              <input value={recCpu} onChange={(e) => setRecCpu(e.target.value)} placeholder="Intel i7-12700" />
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <div className="form-group" style={{ flex: 1 }}>
              <label>Min RAM (GB)</label>
              <input type="number" value={minRam} onChange={(e) => setMinRam(e.target.value)} />
            </div>
            <div className="form-group" style={{ flex: 1 }}>
              <label>Rec RAM (GB)</label>
              <input type="number" value={recRam} onChange={(e) => setRecRam(e.target.value)} />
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
