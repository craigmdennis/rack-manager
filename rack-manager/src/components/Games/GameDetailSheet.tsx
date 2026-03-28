import { useState, useEffect } from 'react';
import { Dialog, ScrollArea } from 'radix-ui';
import { useStore } from '../../store/store';
import type { GameStatus } from '../../types';

export function GameDetailSheet() {
  const selectedGameId = useStore((s) => s.selectedGameId);
  const selectGame = useStore((s) => s.selectGame);
  const games = useStore((s) => s.games);
  const devices = useStore((s) => s.devices);
  const { updateGame, removeGame } = useStore();

  const game = selectedGameId ? games[selectedGameId] : null;
  const isOpen = !!selectedGameId;

  const [editing, setEditing] = useState(false);
  const [name, setName] = useState('');
  const [status, setStatus] = useState<GameStatus>('target');
  const [resolution, setResolution] = useState('');
  const [storageGb, setStorageGb] = useState('');
  const [coverArt, setCoverArt] = useState('');
  const [minGpu, setMinGpu] = useState('');
  const [recGpu, setRecGpu] = useState('');
  const [minCpu, setMinCpu] = useState('');
  const [recCpu, setRecCpu] = useState('');
  const [minRam, setMinRam] = useState('');
  const [recRam, setRecRam] = useState('');

  useEffect(() => {
    if (game) {
      setName(game.name);
      setStatus(game.status);
      setResolution(game.resolution);
      setStorageGb(game.storageGb?.toString() || '');
      setCoverArt(game.coverArt || '');
      setMinGpu(game.requirements.minGpu);
      setRecGpu(game.requirements.recGpu);
      setMinCpu(game.requirements.minCpu);
      setRecCpu(game.requirements.recCpu);
      setMinRam(game.requirements.minRam?.toString() || '');
      setRecRam(game.requirements.recRam?.toString() || '');
      setEditing(false);
    }
  }, [game]);

  function handleSave() {
    if (!game || !name.trim()) return;
    updateGame(game.id, {
      name: name.trim(),
      coverArt: coverArt.trim() || null,
      status,
      resolution,
      storageGb: storageGb ? parseInt(storageGb, 10) : null,
      requirements: {
        minGpu, recGpu, minCpu, recCpu,
        minRam: minRam ? parseInt(minRam, 10) : 0,
        recRam: recRam ? parseInt(recRam, 10) : 0,
      },
    });
    setEditing(false);
  }

  function handleDelete() {
    if (game && confirm(`Remove "${game.name}" from the library?`)) {
      removeGame(game.id);
      selectGame(null);
    }
  }

  const assignedSystems = game
    ? game.systemIds.map((id) => devices[id]).filter(Boolean)
    : [];

  const inputCls = "w-full px-2.5 py-1.5 bg-bg-input border border-border-primary rounded-lg text-text-primary text-[12px] focus:outline-none focus:border-accent";
  const labelCls = "block text-[10px] uppercase tracking-wide text-text-muted mb-0.5";
  const statusColors: Record<GameStatus, string> = {
    playable: 'bg-status-green-bg text-status-green-text',
    playing: 'bg-status-amber-bg text-status-amber-text',
    completed: 'bg-status-green-bg text-status-green-text',
    target: 'bg-status-grey-bg text-status-grey-text',
  };

  return (
    <Dialog.Root open={isOpen} modal={false} onOpenChange={(open) => { if (!open) selectGame(null); }}>
      <Dialog.Portal>
        {isOpen && (
          <div
            className="fixed inset-0 bg-black/40 z-50 md:hidden animate-fade-in"
            onClick={() => selectGame(null)}
          />
        )}
        <Dialog.Content
          className="fixed z-50 inset-x-0 bottom-0 h-[85vh] rounded-t-2xl md:inset-y-0 md:right-0 md:left-auto md:bottom-auto md:w-[400px] md:h-full md:rounded-none bg-bg-card md:shadow-[-4px_0_24px_rgba(0,0,0,0.15)] md:border-l md:border-border-primary flex flex-col animate-slide-up md:animate-slide-in-right"
          onInteractOutside={(e) => {
            if (window.innerWidth >= 768) e.preventDefault();
          }}
        >
          <Dialog.Title className="sr-only">{game?.name || 'Game Details'}</Dialog.Title>

          {/* Mobile handle */}
          <div className="flex items-center justify-center px-4 pt-3 pb-2 shrink-0 relative md:hidden">
            <div className="w-9 h-1 rounded-full bg-text-faint" />
          </div>

          {/* Desktop header */}
          <div className="hidden md:flex items-center justify-between px-5 h-14 shrink-0 border-b border-border-secondary">
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-text-primary">{game?.name || ''}</span>
              {game && (
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${statusColors[game.status]}`}>
                  {game.status}
                </span>
              )}
            </div>
            <Dialog.Close aria-label="Close game details" className="w-8 h-8 text-text-muted text-lg flex items-center justify-center rounded-lg hover:text-text-primary hover:bg-bg-secondary transition-colors">×</Dialog.Close>
          </div>

          {/* Mobile close */}
          <Dialog.Close aria-label="Close game details" className="md:hidden absolute top-1.5 right-3 w-9 h-9 text-text-muted text-xl flex items-center justify-center z-10 hover:text-text-primary transition-colors">×</Dialog.Close>

          {/* Scrollable content */}
          <ScrollArea.Root className="flex-1 min-h-0">
            <ScrollArea.Viewport className="h-full w-full">
              {game && (
                <div className="p-5">
                  {/* Cover art */}
                  {game.coverArt && (
                    <div className="mb-4 rounded-lg overflow-hidden">
                      <img src={game.coverArt} alt={game.name} className="w-full aspect-[2/1] object-cover" />
                    </div>
                  )}

                  {editing ? (
                    /* Edit mode */
                    <div className="space-y-3">
                      <div><label className={labelCls}>Name</label><input value={name} onChange={(e) => setName(e.target.value)} autoFocus className={inputCls} /></div>
                      <div><label className={labelCls}>Status</label>
                        <select value={status} onChange={(e) => setStatus(e.target.value as GameStatus)} className={inputCls}>
                          <option value="target">Target</option>
                          <option value="playable">Playable</option>
                          <option value="playing">Playing</option>
                          <option value="completed">Completed</option>
                        </select>
                      </div>
                      <div><label className={labelCls}>Cover Art URL</label><input value={coverArt} onChange={(e) => setCoverArt(e.target.value)} placeholder="https://..." className={inputCls} /></div>
                      <div className="flex gap-2">
                        <div className="flex-1"><label className={labelCls}>Resolution</label><input value={resolution} onChange={(e) => setResolution(e.target.value)} className={inputCls} /></div>
                        <div className="flex-1"><label className={labelCls}>Storage (GB)</label><input type="number" value={storageGb} onChange={(e) => setStorageGb(e.target.value)} className={inputCls} /></div>
                      </div>
                      <div className="text-[10px] uppercase tracking-widest text-text-muted mt-1">Requirements</div>
                      <div className="flex gap-2">
                        <div className="flex-1"><label className={labelCls}>Min GPU</label><input value={minGpu} onChange={(e) => setMinGpu(e.target.value)} className={inputCls} /></div>
                        <div className="flex-1"><label className={labelCls}>Rec GPU</label><input value={recGpu} onChange={(e) => setRecGpu(e.target.value)} className={inputCls} /></div>
                      </div>
                      <div className="flex gap-2">
                        <div className="flex-1"><label className={labelCls}>Min CPU</label><input value={minCpu} onChange={(e) => setMinCpu(e.target.value)} className={inputCls} /></div>
                        <div className="flex-1"><label className={labelCls}>Rec CPU</label><input value={recCpu} onChange={(e) => setRecCpu(e.target.value)} className={inputCls} /></div>
                      </div>
                      <div className="flex gap-2">
                        <div className="flex-1"><label className={labelCls}>Min RAM (GB)</label><input type="number" value={minRam} onChange={(e) => setMinRam(e.target.value)} className={inputCls} /></div>
                        <div className="flex-1"><label className={labelCls}>Rec RAM (GB)</label><input type="number" value={recRam} onChange={(e) => setRecRam(e.target.value)} className={inputCls} /></div>
                      </div>
                      <div className="flex gap-2 justify-end pt-2">
                        <button type="button" className="px-4 py-1.5 rounded-full text-[11px] font-medium border border-border-primary bg-button-bg text-button-text hover:border-text-muted transition-colors" onClick={() => setEditing(false)}>Cancel</button>
                        <button type="button" className="px-4 py-1.5 rounded-full text-[11px] font-medium bg-accent border-none text-white hover:opacity-90 transition-opacity" onClick={handleSave}>Save</button>
                      </div>
                    </div>
                  ) : (
                    /* View mode */
                    <div className="space-y-4">
                      {/* Info row */}
                      <div className="flex gap-3">
                        {game.resolution && (
                          <div className="px-3 py-2 bg-bg-secondary rounded-lg flex-1">
                            <div className={labelCls}>Resolution</div>
                            <div className="text-xs font-medium text-text-primary">{game.resolution}</div>
                          </div>
                        )}
                        {game.storageGb && (
                          <div className="px-3 py-2 bg-bg-secondary rounded-lg flex-1">
                            <div className={labelCls}>Storage</div>
                            <div className="text-xs font-medium text-text-primary">{game.storageGb} GB</div>
                          </div>
                        )}
                      </div>

                      {/* Requirements */}
                      {(game.requirements.minGpu || game.requirements.recGpu || game.requirements.minCpu || game.requirements.recCpu) && (
                        <div>
                          <div className="text-[10px] uppercase tracking-widest text-text-muted mb-2">Requirements</div>
                          <div className="space-y-1.5">
                            {game.requirements.recGpu && (
                              <div className="flex justify-between px-3 py-2 bg-bg-secondary rounded-lg">
                                <span className="text-[11px] text-text-muted">GPU</span>
                                <span className="text-[11px] text-text-primary font-medium">{game.requirements.recGpu}</span>
                              </div>
                            )}
                            {game.requirements.recCpu && (
                              <div className="flex justify-between px-3 py-2 bg-bg-secondary rounded-lg">
                                <span className="text-[11px] text-text-muted">CPU</span>
                                <span className="text-[11px] text-text-primary font-medium">{game.requirements.recCpu}</span>
                              </div>
                            )}
                            {game.requirements.recRam > 0 && (
                              <div className="flex justify-between px-3 py-2 bg-bg-secondary rounded-lg">
                                <span className="text-[11px] text-text-muted">RAM</span>
                                <span className="text-[11px] text-text-primary font-medium">{game.requirements.recRam} GB</span>
                              </div>
                            )}
                          </div>
                        </div>
                      )}

                      {/* Assigned systems */}
                      {assignedSystems.length > 0 && (
                        <div>
                          <div className="text-[10px] uppercase tracking-widest text-text-muted mb-2">Assigned Systems</div>
                          <div className="space-y-1.5">
                            {assignedSystems.map((device) => (
                              <div key={device.id} className="flex items-center gap-2 px-3 py-2 bg-bg-secondary rounded-lg">
                                <span className="text-xs font-medium text-text-primary">{device.name}</span>
                                {device.system && (
                                  <span className={`px-1.5 py-0.5 rounded-full text-[9px] font-medium ${
                                    device.system.status === 'active' ? 'bg-status-green-bg text-status-green-text' :
                                    device.system.status === 'planning' ? 'bg-status-amber-bg text-status-amber-text' :
                                    'bg-status-grey-bg text-status-grey-text'
                                  }`}>{device.system.status}</span>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Actions */}
                      <div className="flex gap-2 pt-2">
                        <button type="button" className="px-4 py-1.5 rounded-full text-[11px] font-medium border border-status-red-text text-status-red-text hover:bg-status-red-bg transition-colors" onClick={handleDelete}>Delete</button>
                        <div className="flex-1" />
                        <button type="button" className="px-4 py-1.5 rounded-full text-[11px] font-medium bg-accent border-none text-white hover:opacity-90 transition-opacity" onClick={() => setEditing(true)}>Edit</button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </ScrollArea.Viewport>
            <ScrollArea.Scrollbar orientation="vertical" className="flex touch-none select-none p-0.5 transition-colors w-2.5 hover:bg-bg-secondary">
              <ScrollArea.Thumb className="relative flex-1 rounded-full bg-border-primary" />
            </ScrollArea.Scrollbar>
          </ScrollArea.Root>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
