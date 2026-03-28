import { useState } from 'react';
import { Dialog, ScrollArea } from 'radix-ui';
import { useStore } from '../../store/store';
import { SystemTab } from './SystemTab';
import { BudgetTab } from './BudgetTab';

export function DetailSheet() {
  const selectedDeviceId = useStore((s) => s.selectedDeviceId);
  const selectDevice = useStore((s) => s.selectDevice);
  const devices = useStore((s) => s.devices);
  const [activeTab, setActiveTab] = useState<'system' | 'budget'>('system');

  const device = selectedDeviceId ? devices[selectedDeviceId] : null;
  const isSystem = device?.type === 'system';
  const isOpen = !!selectedDeviceId;

  return (
    <Dialog.Root open={isOpen} modal={false} onOpenChange={(open) => { if (!open) selectDevice(null); }}>
      <Dialog.Portal>
        {/* Mobile overlay — click to close */}
        {isOpen && (
          <div
            className="fixed inset-0 bg-black/40 z-50 md:hidden animate-fade-in"
            onClick={() => selectDevice(null)}
          />
        )}
        <Dialog.Content
          className="fixed z-50 inset-x-0 bottom-0 h-[85vh] rounded-t-2xl md:inset-y-0 md:right-0 md:left-auto md:bottom-auto md:w-[400px] md:h-full md:rounded-none bg-bg-card md:shadow-[-4px_0_24px_rgba(0,0,0,0.15)] md:border-l md:border-border-primary flex flex-col animate-slide-up md:animate-slide-in-right"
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
          <div className="hidden md:flex items-center justify-between px-5 h-14 shrink-0 border-b border-border-secondary">
            <div>
              <span className="text-sm font-semibold text-text-primary">{device?.name || ''}</span>
              {device?.system && (
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${
                    device.system.status === 'active' ? 'bg-status-green-bg text-status-green-text' :
                    device.system.status === 'planning' ? 'bg-status-amber-bg text-status-amber-text' :
                    'bg-status-grey-bg text-status-grey-text'
                  }`}>{device.system.status}</span>
                  <span className="text-[11px] text-text-muted">{device.system.user}</span>
                </div>
              )}
            </div>
            <Dialog.Close aria-label="Close device details" className="w-8 h-8 text-text-muted text-lg flex items-center justify-center rounded-lg hover:text-text-primary hover:bg-bg-secondary transition-colors">×</Dialog.Close>
          </div>

          {/* Mobile close */}
          <Dialog.Close aria-label="Close device details" className="md:hidden absolute top-1.5 right-3 w-9 h-9 text-text-muted text-xl flex items-center justify-center z-10 hover:text-text-primary transition-colors">×</Dialog.Close>

          {/* Pill tab bar */}
          {isSystem && (
            <div className="flex gap-1.5 px-5 py-3 shrink-0" role="tablist" aria-label="Device details">
              <button
                id="tab-system"
                role="tab"
                aria-selected={activeTab === 'system'}
                aria-controls="tabpanel-system"
                className={`px-3.5 py-1.5 text-[11px] font-semibold rounded-full transition-colors ${
                  activeTab === 'system'
                    ? 'bg-accent text-tab-active'
                    : 'bg-tab-bg text-tab-inactive hover:text-text-secondary'
                }`}
                onClick={() => setActiveTab('system')}
              >
                System
              </button>
              <button
                id="tab-budget"
                role="tab"
                aria-selected={activeTab === 'budget'}
                aria-controls="tabpanel-budget"
                className={`px-3.5 py-1.5 text-[11px] font-semibold rounded-full transition-colors ${
                  activeTab === 'budget'
                    ? 'bg-accent text-tab-active'
                    : 'bg-tab-bg text-tab-inactive hover:text-text-secondary'
                }`}
                onClick={() => setActiveTab('budget')}
              >
                Budget
              </button>
            </div>
          )}

          {/* Scrollable content */}
          <ScrollArea.Root className="flex-1 min-h-0">
            <ScrollArea.Viewport className="h-full w-full">
              {selectedDeviceId && isSystem && activeTab === 'system' && <div id="tabpanel-system" role="tabpanel" aria-labelledby="tab-system"><SystemTab deviceId={selectedDeviceId} /></div>}
              {selectedDeviceId && isSystem && activeTab === 'budget' && <div id="tabpanel-budget" role="tabpanel" aria-labelledby="tab-budget"><BudgetTab deviceId={selectedDeviceId} /></div>}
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
