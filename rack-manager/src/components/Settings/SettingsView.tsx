import { useRef, useState } from 'react';
import { useStore } from '../../store/store';

const primaryBtn =
  'px-4 py-1.5 rounded-full text-[11px] font-medium bg-accent text-white hover:opacity-90 transition-opacity shrink-0';
const secondaryBtn =
  'px-4 py-1.5 rounded-full text-[11px] font-medium border border-border-primary bg-button-bg text-button-text hover:border-text-muted transition-colors shrink-0';

export function SettingsView() {
  const theme = useStore((s) => s.theme);
  const toggleTheme = useStore((s) => s.toggleTheme);
  const exportData = useStore((s) => s.exportData);
  const importData = useStore((s) => s.importData);
  const syncSteamLibrary = useStore((s) => s.syncSteamLibrary);
  const [steamId, setSteamId] = useState(() => localStorage.getItem('rack-manager-steam-id') ?? '');
  const [syncing, setSyncing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  function handleExport() {
    const json = exportData();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const date = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `rack-manager-${date}.json`;
    a.rel = 'noopener';
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, 0);
    setStatus({ type: 'success', message: 'Data exported.' });
  }

  async function handleFileSelected(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!confirm(`Import "${file.name}"? This will replace all current data.`)) return;
    try {
      const text = await file.text();
      JSON.parse(text);
      importData(text);
      setStatus({ type: 'success', message: `Imported ${file.name}.` });
    } catch {
      setStatus({ type: 'error', message: 'File is not valid JSON.' });
    }
  }

  async function handleSteamSync() {
    setSyncing(true);
    setStatus(null);
    try {
      localStorage.setItem('rack-manager-steam-id', steamId.trim());
      const { added, owned } = await syncSteamLibrary(steamId.trim());
      setStatus({ type: 'success', message: `Steam library synced: ${added} new of ${owned} owned games.` });
    } catch (e) {
      setStatus({ type: 'error', message: e instanceof Error ? e.message : 'Steam sync failed.' });
    } finally {
      setSyncing(false);
    }
  }

  return (
    <div className="flex-1 min-h-0 overflow-auto bg-bg-primary">
      <div className="max-w-2xl mx-auto px-8 py-10 space-y-8">
        <header className="space-y-1">
          <h1 className="text-[20px] font-semibold text-text-primary tracking-tight">Settings</h1>
          <p className="text-[12px] text-text-secondary">Manage appearance and your rack data.</p>
        </header>

        <section className="space-y-2">
          <h2 className="text-[10px] font-semibold text-text-muted uppercase tracking-[0.08em] px-1">Appearance</h2>
          <div className="rounded-xl border border-border-secondary bg-bg-card shadow-sm">
            <Row
              title="Theme"
              description="Switch between light and dark mode."
              action={
                <button onClick={toggleTheme} className={secondaryBtn} aria-label="Toggle theme">
                  <span className="capitalize">{theme}</span>
                </button>
              }
            />
          </div>
        </section>

        <section className="space-y-2">
          <h2 className="text-[10px] font-semibold text-text-muted uppercase tracking-[0.08em] px-1">Data</h2>
          <div className="rounded-xl border border-border-secondary bg-bg-card shadow-sm divide-y divide-border-secondary">
            <Row
              title="Export"
              description="Download all rack, game, and component data as JSON."
              action={
                <button onClick={handleExport} className={primaryBtn}>
                  Export JSON
                </button>
              }
            />
            <Row
              title="Import"
              description="Replace current data with a previously exported file."
              action={
                <>
                  <button onClick={() => fileInputRef.current?.click()} className={secondaryBtn}>
                    Import JSON
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="application/json,.json"
                    onChange={handleFileSelected}
                    className="hidden"
                  />
                </>
              }
            />
            <Row
              title="Steam library"
              description="Add every game your Steam account owns. Existing games are kept. Needs your 17-digit Steam ID and a public game list."
              action={
                <>
                  <input
                    value={steamId}
                    onChange={(e) => setSteamId(e.target.value)}
                    placeholder="7656119..."
                    inputMode="numeric"
                    aria-label="Steam ID"
                    className="w-40 px-2.5 py-1.5 bg-bg-input border border-border-primary rounded-lg text-text-primary text-[12px] focus:outline-none focus:border-accent"
                  />
                  <button onClick={handleSteamSync} disabled={syncing || !steamId.trim()} className={`${primaryBtn} disabled:opacity-50`}>
                    {syncing ? 'Syncing...' : 'Sync'}
                  </button>
                </>
              }
            />
          </div>

          {status && (
            <div
              role="status"
              className={`text-[11px] px-3 py-2 rounded-lg border ${
                status.type === 'success'
                  ? 'bg-status-green-bg border-status-green-bg text-status-green-text'
                  : 'bg-status-red-bg border-status-red-bg text-status-red-text'
              }`}
            >
              {status.message}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

function Row({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-4 px-5 py-4">
      <div className="min-w-0">
        <div className="text-[13px] font-medium text-text-primary">{title}</div>
        <div className="text-[11px] text-text-secondary mt-0.5">{description}</div>
      </div>
      <div className="flex items-center gap-2 shrink-0">{action}</div>
    </div>
  );
}
