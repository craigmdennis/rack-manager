import { useRef, useState } from 'react';
import { useStore } from '../../store/store';

export function SettingsView() {
  const theme = useStore((s) => s.theme);
  const toggleTheme = useStore((s) => s.toggleTheme);
  const exportData = useStore((s) => s.exportData);
  const importData = useStore((s) => s.importData);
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

  function handleImportClick() {
    fileInputRef.current?.click();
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

  return (
    <div className="flex-1 min-h-0 overflow-auto bg-bg-primary">
      <div className="max-w-2xl mx-auto p-8 space-y-8">
        <h1 className="text-2xl font-semibold text-text-primary">Settings</h1>

        <section className="space-y-3">
          <h2 className="text-sm font-semibold text-text-primary uppercase tracking-wide">Appearance</h2>
          <div className="flex items-center justify-between p-4 rounded-lg border border-border-subtle bg-bg-secondary">
            <div>
              <div className="text-sm font-medium text-text-primary">Theme</div>
              <div className="text-xs text-text-secondary">Switch between light and dark mode.</div>
            </div>
            <button
              onClick={toggleTheme}
              className="px-3 py-1.5 text-sm rounded border border-border-subtle text-text-primary hover:bg-bg-primary capitalize"
            >
              {theme}
            </button>
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="text-sm font-semibold text-text-primary uppercase tracking-wide">Data</h2>
          <div className="p-4 rounded-lg border border-border-subtle bg-bg-secondary space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <div className="text-sm font-medium text-text-primary">Export</div>
                <div className="text-xs text-text-secondary">Download all rack, game, and component data as JSON.</div>
              </div>
              <button
                onClick={handleExport}
                className="px-3 py-1.5 text-sm rounded bg-accent-primary text-white hover:opacity-90 shrink-0"
              >
                Export JSON
              </button>
            </div>

            <div className="h-px bg-border-subtle" />

            <div className="flex items-center justify-between gap-4">
              <div>
                <div className="text-sm font-medium text-text-primary">Import</div>
                <div className="text-xs text-text-secondary">Replace current data with a previously exported file.</div>
              </div>
              <button
                onClick={handleImportClick}
                className="px-3 py-1.5 text-sm rounded border border-border-subtle text-text-primary hover:bg-bg-primary shrink-0"
              >
                Import JSON
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                onChange={handleFileSelected}
                className="hidden"
              />
            </div>
          </div>

          {status && (
            <div
              role="status"
              className={`text-xs px-3 py-2 rounded ${
                status.type === 'success'
                  ? 'bg-bg-secondary text-text-primary border border-border-subtle'
                  : 'bg-bg-secondary text-text-primary border border-border-subtle'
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
