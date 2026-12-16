import { useState, useEffect } from 'react';
import { ScrollArea } from 'radix-ui';
import { useStore } from '../../store/store';
import { DeviceSVG } from '../SVG/generator';
import { CloseIcon } from '../icons';
import DOMPurify from 'dompurify';

export function GameDetailSheet({ suppressAnimation }: { suppressAnimation?: boolean }) {
  const selectedGameId = useStore((s) => s.selectedGameId);
  const selectGame = useStore((s) => s.selectGame);
  const creatingGame = useStore((s) => s.creatingGame);
  const stopCreating = useStore((s) => s.stopCreating);
  const games = useStore((s) => s.games);
  const devices = useStore((s) => s.devices);
  const { addGame, updateGame, removeGame } = useStore();

  const game = selectedGameId ? games[selectedGameId] : null;
  const isOpen = !!selectedGameId || creatingGame;

  const [editing, setEditing] = useState(false);
  const [name, setName] = useState('');
  const [resolution, setResolution] = useState('');
  const [storageGb, setStorageGb] = useState('');
  const [coverArt, setCoverArt] = useState('');
  const [steamAppId, setSteamAppId] = useState<number | null>(null);
  const [requirementsHtml, setRequirementsHtml] = useState<{ minimum: string | null; recommended: string | null } | null>(null);
  const [posterLoading, setPosterLoading] = useState(false);
  const [posterPreview, setPosterPreview] = useState<string | null>(null);

  useEffect(() => {
    if (selectedGameId) {
      const g = games[selectedGameId];
      if (g) {
        setName(g.name);
        setResolution(g.resolution);
        setStorageGb(g.storageGb?.toString() || '');
        setCoverArt(g.coverArt || '');
        setSteamAppId(g.steamAppId);
        setRequirementsHtml(g.requirementsHtml);
        setEditing(false);
        setPosterPreview(g.coverArt || null);
      }
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedGameId]);

  // Reset form for creating mode
  useEffect(() => {
    if (creatingGame) {
      setName('');
      setResolution('1440p');
      setStorageGb('');
      setCoverArt('');
      setSteamAppId(null);
      setRequirementsHtml(null);
      setEditing(true);
      setPosterPreview(null);
    }
  }, [creatingGame]);

  // Auto-fetch cover art from Steam when name changes
  useEffect(() => {
    if (!editing || !name.trim()) {
      setPosterPreview(null);
      setPosterLoading(false);
      return;
    }

    // Skip if user has a cover art URL but no auto-fetched preview (manual override)
    if (coverArt && !posterPreview) return;

    setPosterLoading(true);
    const abort = new AbortController();

    const timeout = setTimeout(async () => {
      try {
        const res = await fetch(`/api/steam-search?term=${encodeURIComponent(name.trim())}`, { signal: abort.signal });
        const data = await res.json();
        if (data && data.coverUrl) {
          setCoverArt(data.coverUrl);
          setPosterPreview(data.coverUrl);
          setSteamAppId(data.appId ?? null);
          setRequirementsHtml(data.requirementsHtml ?? null);
        } else {
          setPosterPreview(null);
        }
      } catch (e) {
        if ((e as Error).name !== 'AbortError') {
          setPosterPreview(null);
        }
      } finally {
        if (!abort.signal.aborted) {
          setPosterLoading(false);
        }
      }
    }, 500);

    return () => {
      clearTimeout(timeout);
      abort.abort();
      setPosterLoading(false);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [name, editing]);

  function handleSave() {
    if (!name.trim()) return;

    const gameData = {
      name: name.trim(),
      coverArt: coverArt.trim() || null,
      steamAppId,
      resolution,
      storageGb: storageGb ? parseInt(storageGb, 10) : null,
      requirementsHtml,
    };

    if (creatingGame) {
      const id = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/-+$/, '');
      const newId = `${id}-${Date.now()}`;
      addGame({ id: newId, systemIds: [], ...gameData });
      stopCreating();
      selectGame(newId);
      return;
    }

    if (!game) return;
    updateGame(game.id, gameData);
    setEditing(false);
  }

  function handleDelete() {
    if (game && confirm(`Remove "${game.name}" from the library?`)) {
      removeGame(game.id);
      selectGame(null);
    }
  }

  function handleClose() {
    if (creatingGame) {
      stopCreating();
    } else {
      selectGame(null);
    }
  }

  const assignedSystems = game
    ? game.systemIds.map((id) => devices[id]).filter(Boolean)
    : [];

  const inputCls = "w-full px-2.5 py-1.5 bg-bg-input border border-border-primary rounded-lg text-text-primary text-[12px] focus:outline-none focus:border-accent";
  const labelCls = "block text-[10px] uppercase tracking-wide text-text-muted mb-0.5";

  const panelTitle = creatingGame ? 'Add Game' : (game?.name || 'Game Details');

  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/40 z-50 md:hidden animate-fade-in"
          onClick={handleClose}
        />
      )}
      <div
        className={`fixed z-50 inset-x-0 bottom-0 h-[85vh] rounded-t-2xl md:inset-y-0 md:right-0 md:left-auto md:bottom-auto md:w-110 md:h-full md:rounded-none bg-bg-card md:shadow-[-4px_0_24px_rgba(0,0,0,0.15)] md:border-l md:border-border-primary flex flex-col ${
          suppressAnimation
            ? isOpen ? '' : 'hidden'
            : isOpen
              ? 'animate-slide-up md:animate-slide-in-right'
              : 'translate-y-full md:translate-y-0 md:translate-x-[calc(100%+32px)]'
        } ${!isOpen && !suppressAnimation ? 'pointer-events-none' : ''}`}
        role="complementary"
        aria-label={panelTitle}
      >
        {isOpen && (
          <>
            {/* Mobile handle */}
            <div className="flex items-center justify-center px-4 pt-3 pb-2 shrink-0 relative md:hidden">
              <div className="w-9 h-1 rounded-full bg-text-faint" />
            </div>

            {/* Desktop header */}
            <div className="hidden md:flex items-center justify-between px-5 h-14 shrink-0 border-b border-border-secondary">
              <span className="text-sm font-semibold text-text-primary">{panelTitle}</span>
              <button type="button" aria-label="Close game details" className="w-8 h-8 text-text-muted flex items-center justify-center rounded-lg hover:text-text-primary hover:bg-bg-secondary transition-colors" onClick={handleClose}><CloseIcon /></button>
            </div>

            {/* Mobile close */}
            <button type="button" aria-label="Close game details" className="md:hidden absolute top-1.5 right-3 w-9 h-9 text-text-muted flex items-center justify-center z-10 hover:text-text-primary transition-colors" onClick={handleClose}><CloseIcon size={20} /></button>

            {/* Scrollable content */}
            <ScrollArea.Root className="flex-1 min-h-0">
              <ScrollArea.Viewport className="h-full w-full">
                <div className="p-5">
                  {/* Cover art (view mode only) */}
                  {!creatingGame && game?.coverArt && !editing && (
                    <div className="mb-4 rounded-lg overflow-hidden bg-bg-secondary">
                      <img src={game.coverArt} alt={game.name} className="w-full aspect-[2/3] object-cover" />
                    </div>
                  )}

                  {editing ? (
                    /* Edit / Create mode */
                    <div className="space-y-3">
                      <div><label className={labelCls}>Name</label><input value={name} onChange={(e) => setName(e.target.value)} autoFocus className={inputCls} /></div>

                      {/* Poster preview */}
                      {posterLoading && (
                        <div className="h-24 rounded-lg bg-bg-secondary flex items-center justify-center">
                          <span className="text-[11px] text-text-muted animate-pulse">Searching Steam...</span>
                        </div>
                      )}
                      {!posterLoading && posterPreview && (
                        <div className="rounded-lg overflow-hidden bg-bg-secondary">
                          <img src={posterPreview} alt="Cover art preview" className="w-full aspect-[2/3] object-cover" />
                        </div>
                      )}

                      {/* Cover art URL (manual override) */}
                      <div>
                        <label className={labelCls}>Cover Art URL</label>
                        <input
                          value={coverArt}
                          onChange={(e) => {
                            setCoverArt(e.target.value);
                            setPosterPreview(e.target.value || null);
                          }}
                          placeholder="Auto-filled from Steam, or paste URL"
                          className={inputCls}
                        />
                      </div>
                      <div className="flex gap-2">
                        <div className="flex-1"><label className={labelCls}>Resolution</label><input value={resolution} onChange={(e) => setResolution(e.target.value)} className={inputCls} /></div>
                        <div className="flex-1"><label className={labelCls}>Storage (GB)</label><input type="number" min="0" step="1" value={storageGb} onChange={(e) => setStorageGb(e.target.value)} className={inputCls} /></div>
                      </div>
                      {requirementsHtml && (requirementsHtml.minimum || requirementsHtml.recommended) && (
                        <div>
                          <div className="text-[10px] uppercase tracking-widest text-text-muted mt-1 mb-1">Requirements (from Steam)</div>
                          {/* Steam HTML is sanitized with DOMPurify before rendering to prevent XSS */}
                          <div className="text-[11px] text-text-secondary bg-bg-secondary rounded-lg p-2 steam-requirements"
                            dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(
                              (requirementsHtml.recommended || requirementsHtml.minimum) ?? ''
                            ) }}
                          />
                        </div>
                      )}
                    </div>
                  ) : game ? (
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

                      {/* Requirements from Steam */}
                      {game.requirementsHtml && (game.requirementsHtml.minimum || game.requirementsHtml.recommended) && (
                        <div>
                          <div className="text-[10px] uppercase tracking-widest text-text-muted mb-2">Requirements</div>
                          {game.requirementsHtml.minimum && (
                            <div className="mb-3">
                              <div className="text-[10px] uppercase tracking-wide text-text-muted mb-1">Minimum</div>
                              {/* Steam HTML is sanitized with DOMPurify before rendering to prevent XSS */}
                              <div className="text-[11px] text-text-primary bg-bg-secondary rounded-lg p-3 steam-requirements"
                                dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(game.requirementsHtml.minimum) }}
                              />
                            </div>
                          )}
                          {game.requirementsHtml.recommended && (
                            <div>
                              <div className="text-[10px] uppercase tracking-wide text-text-muted mb-1">Recommended</div>
                              {/* Steam HTML is sanitized with DOMPurify before rendering to prevent XSS */}
                              <div className="text-[11px] text-text-primary bg-bg-secondary rounded-lg p-3 steam-requirements"
                                dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(game.requirementsHtml.recommended) }}
                              />
                            </div>
                          )}
                        </div>
                      )}

                      {/* Assigned systems */}
                      {assignedSystems.length > 0 && (
                        <div>
                          <div className="text-[10px] uppercase tracking-widest text-text-muted mb-2">Assigned Systems</div>
                          <div className="space-y-1.5">
                            {assignedSystems.map((device) => (
                              <div key={device.id} className="bg-bg-secondary rounded-lg overflow-hidden">
                                <div className="w-full [&_svg]:block [&_svg]:w-full [&_svg]:h-auto">
                                  <DeviceSVG name={device.name} productName={device.productName} uSize={device.uSize} templateId={device.templateId} />
                                </div>
                                <div className="px-3 py-2 flex items-center justify-between">
                                  <span className="text-xs font-medium text-text-primary">{device.name}</span>
                                  {device.system && (
                                    <span className={`px-1.5 py-0.5 rounded-full text-[9px] font-medium ${
                                      device.system.status === 'active' ? 'bg-status-green-bg text-status-green-text' :
                                      device.system.status === 'planning' ? 'bg-status-amber-bg text-status-amber-text' :
                                      'bg-status-grey-bg text-status-grey-text'
                                    }`}>{device.system.status}</span>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                    </div>
                  ) : null}
                </div>
              </ScrollArea.Viewport>
              <ScrollArea.Scrollbar orientation="vertical" className="flex touch-none select-none p-0.5 transition-colors w-2.5 hover:bg-bg-secondary">
                <ScrollArea.Thumb className="relative flex-1 rounded-full bg-border-primary" />
              </ScrollArea.Scrollbar>
            </ScrollArea.Root>

            {/* Actions stay visible while the content above scrolls */}
            {(editing || game) && (
              <div className="flex gap-2 px-5 py-3 shrink-0 border-t border-border-secondary bg-bg-card">
                {editing ? (
                  <>
                    <div className="flex-1" />
                    {creatingGame ? (
                      <button type="button" className="px-4 py-1.5 rounded-full text-[11px] font-medium border border-border-primary bg-button-bg text-button-text hover:border-text-muted transition-colors" onClick={handleClose}>Cancel</button>
                    ) : (
                      <button type="button" className="px-4 py-1.5 rounded-full text-[11px] font-medium border border-border-primary bg-button-bg text-button-text hover:border-text-muted transition-colors" onClick={() => setEditing(false)}>Cancel</button>
                    )}
                    <button type="button" className="px-4 py-1.5 rounded-full text-[11px] font-medium bg-accent border-none text-white hover:opacity-90 transition-opacity" onClick={handleSave}>{creatingGame ? 'Add' : 'Save'}</button>
                  </>
                ) : (
                  <>
                    <button type="button" className="px-4 py-1.5 rounded-full text-[11px] font-medium border border-status-red-text text-status-red-text hover:bg-status-red-bg transition-colors" onClick={handleDelete}>Delete</button>
                    <div className="flex-1" />
                    <button type="button" className="px-4 py-1.5 rounded-full text-[11px] font-medium border border-border-primary bg-button-bg text-button-text hover:border-text-muted transition-colors" onClick={() => setEditing(true)}>Edit</button>
                  </>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </>
  );
}
