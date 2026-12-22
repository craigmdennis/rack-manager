import { useState, useEffect, useMemo } from 'react';
import { useStore } from '../../store/store';
import { DeviceSVG } from '../SVG/generator';
import { DetailPanel } from '../DetailPanel';
import { inputCls, labelCls, btn, btnPrimary, btnDanger, statusClass, newId } from '../ui';
import DOMPurify from 'dompurify';

/** Requirements text from the Steam store. Sanitised before it is rendered, to prevent XSS. */
function SteamHtml({ html, className }: { html: string; className: string }) {
  const clean = useMemo(() => DOMPurify.sanitize(html), [html]);
  return <div className={`text-[11px] bg-bg-secondary rounded-lg steam-requirements ${className}`} dangerouslySetInnerHTML={{ __html: clean }} />;
}

export function GameDetailSheet({ suppressAnimation }: { suppressAnimation?: boolean }) {
  const selectedGameId = useStore((s) => s.selectedGameId);
  const selectGame = useStore((s) => s.selectGame);
  const creatingGame = useStore((s) => s.creatingGame);
  const stopCreating = useStore((s) => s.stopCreating);
  const games = useStore((s) => s.games);
  const devices = useStore((s) => s.devices);
  const addGame = useStore((s) => s.addGame);
  const updateGame = useStore((s) => s.updateGame);
  const removeGame = useStore((s) => s.removeGame);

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
      const id = newId(name);
      addGame({ id, systemIds: [], ...gameData });
      stopCreating();
      selectGame(id);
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

  return (
    <DetailPanel
      open={isOpen}
      suppressAnimation={suppressAnimation}
      title={creatingGame ? 'Add Game' : (game?.name || 'Game Details')}
      noun="game"
      onClose={handleClose}
      footer={(editing || game) && (
        <div className="flex gap-2">
          {editing ? (
            <>
              <div className="flex-1" />
              <button type="button" className={btn} onClick={creatingGame ? handleClose : () => setEditing(false)}>Cancel</button>
              <button type="button" className={btnPrimary} onClick={handleSave}>{creatingGame ? 'Add' : 'Save'}</button>
            </>
          ) : (
            <>
              <button type="button" className={btnDanger} onClick={handleDelete}>Delete</button>
              <div className="flex-1" />
              <button type="button" className={btn} onClick={() => setEditing(true)}>Edit</button>
            </>
          )}
        </div>
      )}
    >
      {isOpen && (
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
                  <SteamHtml html={(requirementsHtml.recommended || requirementsHtml.minimum) ?? ''} className="text-text-secondary p-2" />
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
                      <SteamHtml html={game.requirementsHtml.minimum} className="text-text-primary p-3" />
                    </div>
                  )}
                  {game.requirementsHtml.recommended && (
                    <div>
                      <div className="text-[10px] uppercase tracking-wide text-text-muted mb-1">Recommended</div>
                      <SteamHtml html={game.requirementsHtml.recommended} className="text-text-primary p-3" />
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
                          <DeviceSVG name={device.name} productName={device.productName} uSize={device.uSize} templateId={device.templateId} mount={device.mount} />
                        </div>
                        <div className="px-3 py-2 flex items-center justify-between">
                          <span className="text-xs font-medium text-text-primary">{device.name}</span>
                          {device.system && (
                            <span className={`px-1.5 py-0.5 rounded-full text-[9px] font-medium ${statusClass(device.system.status)}`}>{device.system.status}</span>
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
      )}
    </DetailPanel>
  );
}
