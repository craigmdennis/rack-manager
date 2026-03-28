import { useState } from 'react';
import { useStore } from '../../store/store';
import type { Components } from '../../types';
import { AggregatedRequirements } from './AggregatedRequirements';
import './DetailPanel.css';

interface Props {
  deviceId: string;
}

const COMPONENT_LABELS: { key: keyof Components; label: string }[] = [
  { key: 'cpu', label: 'CPU' },
  { key: 'gpu', label: 'GPU' },
  { key: 'motherboard', label: 'Motherboard' },
  { key: 'ram', label: 'RAM' },
  { key: 'psu', label: 'PSU' },
  { key: 'cooler', label: 'Cooler' },
  { key: 'storage', label: 'Storage' },
];

export function SystemTab({ deviceId }: Props) {
  const { devices, games, updateDevice, unassignGame, assignGame } = useStore();
  const device = devices[deviceId];
  const [editingField, setEditingField] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');
  const [showAssigner, setShowAssigner] = useState(false);

  if (!device?.system) return <div className="tab-content"><p className="text-muted">Select a system to view details.</p></div>;

  const assignedGames = Object.values(games).filter((g) => g.systemIds.includes(deviceId));
  const unassignedGames = Object.values(games).filter((g) => !g.systemIds.includes(deviceId));

  function startEdit(key: string, currentValue: string | null) {
    setEditingField(key);
    setEditValue(currentValue || '');
  }

  function saveEdit(key: keyof Components) {
    if (!device.system) return;
    const newComponents = { ...device.system.components, [key]: editValue.trim() || null };
    updateDevice(deviceId, { system: { ...device.system, components: newComponents } });
    setEditingField(null);
  }

  return (
    <div className="tab-content">
      <div className="device-header">
        <h3>{device.name}</h3>
        <span className={`status-badge status-${device.system.status}`}>{device.system.status}</span>
        <span className="user-label">{device.system.user}</span>
      </div>

      <AggregatedRequirements deviceId={deviceId} />

      <div className="section-label">Components</div>
      <div className="components-list">
        {COMPONENT_LABELS.map(({ key, label }) => (
          <div
            key={key}
            className="component-row"
            onClick={() => startEdit(key, device.system!.components[key])}
          >
            <span className="component-label">{label}</span>
            {editingField === key ? (
              <input
                className="component-edit"
                value={editValue}
                onChange={(e) => setEditValue(e.target.value)}
                onBlur={() => saveEdit(key)}
                onKeyDown={(e) => { if (e.key === 'Enter') saveEdit(key); if (e.key === 'Escape') setEditingField(null); }}
                autoFocus
                onClick={(e) => e.stopPropagation()}
              />
            ) : (
              <span className={`component-value ${!device.system!.components[key] ? 'tbd' : ''}`}>
                {device.system!.components[key] || 'TBD'}
              </span>
            )}
          </div>
        ))}
      </div>

      {/* Assigned Games */}
      <div className="section-label" style={{ marginTop: 16 }}>Assigned Games</div>
      <div className="assigned-games">
        {assignedGames.length === 0 && <p className="text-muted" style={{ fontSize: 12 }}>No games assigned</p>}
        {assignedGames.map((game) => (
          <div key={game.id} className="assigned-game-row">
            <div
              className="game-thumb"
              style={{
                background: game.coverArt
                  ? `url(${game.coverArt}) center/cover`
                  : 'linear-gradient(135deg, #1a0a2e, #0a1a3a, #4a2a0a)',
              }}
            />
            <div className="game-info">
              <div className="game-name">{game.name}</div>
              <div className="game-meta">
                {game.resolution}{game.storageGb ? ` · ${game.storageGb}GB` : ''}
              </div>
            </div>
            <button className="unassign-btn" onClick={() => unassignGame(game.id, deviceId)}>×</button>
          </div>
        ))}
      </div>

      {unassignedGames.length > 0 && (
        <>
          <button className="assign-btn" onClick={() => setShowAssigner(!showAssigner)}>
            + Assign Game
          </button>
          {showAssigner && (
            <div className="assigner-dropdown">
              {unassignedGames.map((game) => (
                <div
                  key={game.id}
                  className="assigner-option"
                  onClick={() => { assignGame(game.id, deviceId); setShowAssigner(false); }}
                >
                  {game.name}
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* Peripherals */}
      {device.system.peripherals.length > 0 && (
        <>
          <div className="section-label" style={{ marginTop: 16 }}>Peripherals</div>
          {device.system.peripherals.map((p, i) => (
            <div key={i} className="component-row">
              <span className="component-value">{p}</span>
            </div>
          ))}
        </>
      )}
    </div>
  );
}
