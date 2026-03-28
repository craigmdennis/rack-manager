import { useState } from 'react';
import { Dialog, ScrollArea } from 'radix-ui';
import { useStore } from '../../store/store';
import { SystemTab } from './SystemTab';
import { BudgetTab } from './BudgetTab';

export function DetailSheet() {
  const selectedDeviceId = useStore((s) => s.selectedDeviceId);
  const selectDevice = useStore((s) => s.selectDevice);
  const devices = useStore((s) => s.devices);
  const { exportData, importData } = useStore();
  const [activeTab, setActiveTab] = useState<'system' | 'budget'>('system');

  const device = selectedDeviceId ? devices[selectedDeviceId] : null;
  const isSystem = device?.type === 'system';
  const isOpen = !!selectedDeviceId;

  return (
    <Dialog.Root open={isOpen} onOpenChange={(open) => { if (!open) selectDevice(null); }}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 bg-black/40 z-50 md:hidden" />
        <Dialog.Content
          className="fixed z-50 inset-x-0 bottom-0 h-[85vh] rounded-t-2xl md:inset-y-0 md:right-0 md:left-auto md:bottom-auto md:w-[400px] md:h-full md:rounded-none bg-bg-primary shadow-[0_-4px_24px_rgba(0,0,0,0.2)] md:shadow-[-4px_0_24px_rgba(0,0,0,0.15)] md:border-l md:border-border-primary flex flex-col"
          onInteractOutside={(e) => {
            if (window.innerWidth >= 768) e.preventDefault();
          }}
        >
          <Dialog.Title className="sr-only">{device?.name || 'Device Details'}</Dialog.Title>

          {/* Mobile handle */}
          <div className="flex items-center justify-center px-4 pt-3 pb-2 shrink-0 relative md:hidden">
            <div className="w-9 h-1 rounded-full bg-text-faint" />
          </div>
          {/* Desktop header */}
          <div className="hidden md:flex items-center justify-between px-4 py-3 shrink-0 border-b border-border-primary">
            <span className="text-sm font-semibold">{device?.name || ''}</span>
            <Dialog.Close className="w-8 h-8 rounded-full border border-border-primary bg-bg-card text-text-primary text-lg flex items-center justify-center hover:bg-bg-secondary">×</Dialog.Close>
          </div>

          {/* Mobile close */}
          <Dialog.Close className="md:hidden absolute top-1.5 right-3 w-9 h-9 rounded-full border border-border-primary bg-bg-card text-text-primary text-xl flex items-center justify-center shadow-sm z-10">×</Dialog.Close>

          {/* Tab bar */}
          {isSystem && (
            <div className="flex border-b border-border-primary bg-tab-bg shrink-0">
              <button className={`px-4 py-2.5 text-xs border-b-2 transition-colors ${activeTab === 'system' ? 'text-tab-active border-accent font-semibold' : 'text-tab-inactive border-transparent'}`} onClick={() => setActiveTab('system')}>System</button>
              <button className={`px-4 py-2.5 text-xs border-b-2 transition-colors ${activeTab === 'budget' ? 'text-tab-active border-accent font-semibold' : 'text-tab-inactive border-transparent'}`} onClick={() => setActiveTab('budget')}>Budget</button>
            </div>
          )}

          {/* Scrollable content */}
          <ScrollArea.Root className="flex-1 min-h-0">
            <ScrollArea.Viewport className="h-full w-full">
              {selectedDeviceId && isSystem && activeTab === 'system' && <SystemTab deviceId={selectedDeviceId} />}
              {selectedDeviceId && isSystem && activeTab === 'budget' && <BudgetTab deviceId={selectedDeviceId} />}
              {selectedDeviceId && !isSystem && (
                <div className="p-5">
                  <p className="text-text-muted">{device?.name} is not a computer system.</p>
                  <div className="flex gap-2 mt-4 pt-4 border-t border-border-secondary">
                    <button className="px-4 py-2 rounded text-xs font-medium border border-border-primary bg-button-bg text-button-text hover:border-text-muted" onClick={() => { const json = exportData(); const blob = new Blob([json], { type: 'application/json' }); const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = 'rack-manager-data.json'; a.click(); URL.revokeObjectURL(url); }}>Export Data</button>
                    <label className="px-4 py-2 rounded text-xs font-medium border border-border-primary bg-button-bg text-button-text hover:border-text-muted cursor-pointer">
                      Import Data
                      <input type="file" accept=".json" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) { const r = new FileReader(); r.onload = () => { if (typeof r.result === 'string') importData(r.result); }; r.readAsText(f); } }} />
                    </label>
                  </div>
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
