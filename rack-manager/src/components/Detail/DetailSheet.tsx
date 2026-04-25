import { useState, useEffect } from 'react';
import { ScrollArea } from 'radix-ui';
import { useStore } from '../../store/store';
import { SystemTab } from './SystemTab';
import type { DeviceType, SystemStatus } from '../../types';
import { CloseIcon } from '../icons';

type TabId = 'device' | 'system';

export function DetailSheet({ suppressAnimation }: { suppressAnimation?: boolean }) {
  const selectedDeviceId = useStore((s) => s.selectedDeviceId);
  const selectedComponentId = useStore((s) => s.selectedComponentId);
  const selectDevice = useStore((s) => s.selectDevice);
  const creatingDevice = useStore((s) => s.creatingDevice);
  const creatingComponent = useStore((s) => s.creatingComponent);
  const creatingAtU = useStore((s) => s.creatingAtU);
  const stopCreating = useStore((s) => s.stopCreating);
  const devices = useStore((s) => s.devices);
  const rack = useStore((s) => s.rack);
  const addDevice = useStore((s) => s.addDevice);
  const updateDevice = useStore((s) => s.updateDevice);
  const removeDevice = useStore((s) => s.removeDevice);
  const compactRack = useStore((s) => s.compactRack);
  const [activeTab, setActiveTab] = useState<TabId>('device');
  const [error, setError] = useState<string | null>(null);
  const [showCompactPrompt, setShowCompactPrompt] = useState(false);

  const device = selectedDeviceId ? devices[selectedDeviceId] : null;
  const isSystem = device?.type === 'system';
  const isOpen = !!selectedDeviceId || creatingDevice;
  const isComponentSheetOpen = !!selectedComponentId || creatingComponent;

  // Edit state for device tab
  const [name, setName] = useState('');
  const [productName, setProductName] = useState('');
  const [uSize, setUSize] = useState(1);
  const [deviceIsSystem, setDeviceIsSystem] = useState(false);
  const [deviceType, setDeviceType] = useState<DeviceType>('utility');
  const [editing, setEditing] = useState(false);
  const [systemUser, setSystemUser] = useState('');
  const [systemStatus, setSystemStatus] = useState<SystemStatus>('planning');

  // Sync form state when a different device is selected
  useEffect(() => {
    if (selectedDeviceId) {
      const dev = devices[selectedDeviceId];
      if (dev) {
        setName(dev.name);
        setProductName(dev.productName);
        setUSize(dev.uSize);
        setDeviceIsSystem(dev.type === 'system');
        setDeviceType(dev.type === 'system' ? 'utility' : dev.type);
        setSystemUser(dev.system?.user || '');
        setSystemStatus(dev.system?.status || 'planning');
        setEditing(false);
        setActiveTab(dev.type === 'system' ? 'system' : 'device');
      }
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedDeviceId]);

  // Reset form for creating mode
  useEffect(() => {
    if (creatingDevice) {
      setName('');
      setProductName('');
      setUSize(1);
      setDeviceIsSystem(false);
      setDeviceType('utility');
      setSystemUser('');
      setSystemStatus('planning');
      setEditing(true);
      setActiveTab('device');
      setError(null);
      setShowCompactPrompt(false);
    }
  }, [creatingDevice]);

  function findFirstAvailableU(): number {
    const occupied = new Set<number>();
    for (const slot of rack.slots) {
      const dev = devices[slot.deviceId];
      if (!dev) continue;
      for (let u = slot.startU; u < slot.startU + dev.uSize; u++) {
        occupied.add(u);
      }
    }
    for (let u = 1; u <= rack.totalU - uSize + 1; u++) {
      let fits = true;
      for (let i = 0; i < uSize; i++) {
        if (occupied.has(u + i)) { fits = false; break; }
      }
      if (fits) return u;
    }
    return -1;
  }

  function getRackSpaceInfo() {
    const occupied = new Set<number>();
    for (const slot of rack.slots) {
      const dev = devices[slot.deviceId];
      if (!dev) continue;
      for (let u = slot.startU; u < slot.startU + dev.uSize; u++) {
        occupied.add(u);
      }
    }
    let totalFree = 0;
    let largestGap = 0;
    let currentGap = 0;
    for (let u = 1; u <= rack.totalU; u++) {
      if (!occupied.has(u)) {
        totalFree++;
        currentGap++;
        largestGap = Math.max(largestGap, currentGap);
      } else {
        currentGap = 0;
      }
    }
    return { totalFree, largestGap };
  }

  function handleSave() {
    setError(null);
    setShowCompactPrompt(false);

    if (!name.trim()) {
      setError('Name is required');
      return;
    }

    if (creatingDevice) {
      const { totalFree, largestGap } = getRackSpaceInfo();

      if (totalFree < uSize) {
        setError(`Not enough space -- need ${uSize}U but only ${totalFree}U free`);
        return;
      }

      const id = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/-+$/, '');
      let startU: number;

      if (creatingAtU != null) {
        // Validate the specific position has room
        const occupied = new Set<number>();
        for (const slot of rack.slots) {
          const dev = devices[slot.deviceId];
          if (!dev) continue;
          for (let u = slot.startU; u < slot.startU + dev.uSize; u++) {
            occupied.add(u);
          }
        }
        let fits = true;
        for (let i = 0; i < uSize; i++) {
          const u = creatingAtU + i;
          if (u > rack.totalU || occupied.has(u)) { fits = false; break; }
        }
        if (!fits) {
          setError(`${uSize}U device does not fit at U${creatingAtU}`);
          setShowCompactPrompt(true);
          return;
        }
        startU = creatingAtU;
      } else {
        startU = findFirstAvailableU();
        if (startU === -1) {
          setError(`No contiguous ${uSize}U gap available (largest gap is ${largestGap}U)`);
          setShowCompactPrompt(true);
          return;
        }
      }

      const newId = `${id}-${Date.now()}`;
      addDevice(
        {
          id: newId,
          name: name.trim(),
          productName: productName.trim() || name.trim(),
          type: deviceIsSystem ? 'system' : deviceType,
          uSize,
          system: deviceIsSystem
            ? {
                user: systemUser.trim(),
                status: systemStatus,
              }
            : null,
        },
        startU
      );
      stopCreating();
      selectDevice(newId);
      return;
    }

    if (!device) return;
    const updates: Parameters<typeof updateDevice>[1] = {
      name: name.trim(),
      productName: productName.trim() || name.trim(),
      uSize,
      type: deviceIsSystem ? 'system' : deviceType,
    };
    if (deviceIsSystem) {
      updates.system = {
        user: systemUser.trim(),
        status: systemStatus,
      };
    } else {
      updates.system = null;
    }
    updateDevice(device.id, updates);
    setEditing(false);
  }

  function handleDelete() {
    if (device && confirm(`Delete "${device.name}" from the rack?`)) {
      removeDevice(device.id);
    }
  }

  function handleClose() {
    if (creatingDevice) {
      stopCreating();
    } else {
      selectDevice(null);
    }
  }

  const inputCls = "w-full px-2.5 py-1.5 bg-bg-input border border-border-primary rounded-lg text-text-primary text-[12px] focus:outline-none focus:border-accent";
  const selectCls = `${inputCls} appearance-none bg-[length:16px_16px] bg-[position:right_8px_center] bg-no-repeat bg-[url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%236b7280' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E")] pr-8`;
  const labelCls = "block text-[10px] uppercase tracking-wide text-text-muted mb-0.5";

  const tabs: { id: TabId; label: string; show: boolean }[] = [
    { id: 'system', label: 'System', show: !creatingDevice && isSystem },
    { id: 'device', label: 'Device', show: true },
  ];

  const panelTitle = creatingDevice ? 'Add Device' : (device?.name || 'Device Details');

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
        className={`fixed z-50 inset-x-0 bottom-0 h-[85vh] rounded-t-2xl md:inset-y-0 md:right-0 md:left-auto md:bottom-auto md:w-110 md:h-full md:rounded-none bg-bg-card md:shadow-[-4px_0_24px_rgba(0,0,0,0.15)] md:border-l md:border-border-primary flex flex-col md:transition-transform md:duration-200 md:ease-out ${
          suppressAnimation
            ? isOpen ? '' : 'hidden'
            : isOpen
              ? 'animate-slide-up md:animate-slide-in-right'
              : 'translate-y-full md:translate-y-0 md:translate-x-full'
        } ${isOpen && isComponentSheetOpen ? 'md:-translate-x-[80px]' : ''} ${!isOpen && !suppressAnimation ? 'pointer-events-none' : ''}`}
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
              <div>
                <span className="text-sm font-semibold text-text-primary">{panelTitle}</span>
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
              <button type="button" aria-label="Close device details" className="w-8 h-8 text-text-muted flex items-center justify-center rounded-lg hover:text-text-primary hover:bg-bg-secondary transition-colors" onClick={handleClose}><CloseIcon /></button>
            </div>

            {/* Mobile close */}
            <button type="button" aria-label="Close device details" className="md:hidden absolute top-1.5 right-3 w-9 h-9 text-text-muted flex items-center justify-center z-10 hover:text-text-primary transition-colors" onClick={handleClose}><CloseIcon size={20} /></button>

            {/* Underline tab bar */}
            {!creatingDevice && (
              <div className="flex px-5 shrink-0 border-b border-border-secondary" role="tablist" aria-label="Device details">
                {tabs.filter((t) => t.show).map((tab) => (
                  <button
                    key={tab.id}
                    id={`tab-${tab.id}`}
                    role="tab"
                    aria-selected={activeTab === tab.id}
                    aria-controls={`tabpanel-${tab.id}`}
                    className={`px-3 py-2.5 text-[11px] font-semibold transition-colors relative ${
                      activeTab === tab.id
                        ? 'text-text-primary after:absolute after:bottom-0 after:inset-x-0 after:h-0.5 after:bg-accent after:rounded-full'
                        : 'text-text-muted hover:text-text-secondary'
                    }`}
                    onClick={() => setActiveTab(tab.id)}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            )}

            {/* Scrollable content */}
            <ScrollArea.Root className="flex-1 min-h-0">
              <ScrollArea.Viewport className="h-full w-full">
                {/* Device tab / Create form */}
                {(activeTab === 'device' || creatingDevice) && (
                  <div id="tabpanel-device" role="tabpanel" aria-labelledby="tab-device" className="p-5">
                    {editing ? (
                      <div className="space-y-3">
                        <div><label className={labelCls}>Name</label><input value={name} onChange={(e) => { setName(e.target.value); setError(null); }} autoFocus className={inputCls} /></div>
                        <div><label className={labelCls}>Product Name</label><input value={productName} onChange={(e) => setProductName(e.target.value)} className={inputCls} /></div>
                        <div><label className={labelCls}>U Size</label><input type="number" min="1" max="25" step="1" value={uSize} onChange={(e) => { setUSize(Number(e.target.value)); setError(null); setShowCompactPrompt(false); }} className={inputCls} /></div>
                        <div>
                          <label className={labelCls}>Type</label>
                          <select value={deviceIsSystem ? 'system' : deviceType} onChange={(e) => { const v = e.target.value as DeviceType; if (v === 'system') { setDeviceIsSystem(true); } else { setDeviceIsSystem(false); setDeviceType(v); } }} className={selectCls}>
                            <option value="system">Computer</option>
                            <option value="utility">Utility</option>
                            <option value="network">Network</option>
                            <option value="power">Power</option>
                            <option value="cooling">Cooling</option>
                            <option value="storage">Storage</option>
                            <option value="shelf">Shelf</option>
                          </select>
                        </div>
                        {deviceIsSystem && (
                          <>
                            <div><label className={labelCls}>User</label><input value={systemUser} onChange={(e) => setSystemUser(e.target.value)} className={inputCls} placeholder="e.g. Craig" /></div>
                            <div>
                              <label className={labelCls}>Status</label>
                              <select value={systemStatus} onChange={(e) => setSystemStatus(e.target.value as SystemStatus)} className={selectCls}>
                                <option value="planning">Planning</option>
                                <option value="active">Active</option>
                                <option value="retired">Retired</option>
                              </select>
                            </div>
                          </>
                        )}
                        {error && (
                          <div className="rounded-lg bg-status-red-bg px-3 py-2 text-[11px] text-status-red-text">
                            {error}
                            {showCompactPrompt && (
                              <button
                                type="button"
                                className="mt-1.5 block w-full px-3 py-1.5 rounded-full text-[11px] font-medium border border-status-red-text text-status-red-text hover:bg-status-red-text hover:text-white transition-colors"
                                onClick={() => {
                                  compactRack();
                                  setError(null);
                                  setShowCompactPrompt(false);
                                }}
                              >
                                Compact rack to make room
                              </button>
                            )}
                          </div>
                        )}
                        <div className="flex gap-2 justify-end pt-2">
                          {creatingDevice ? (
                            <button type="button" className="px-4 py-1.5 rounded-full text-[11px] font-medium border border-border-primary bg-button-bg text-button-text hover:border-text-muted transition-colors" onClick={handleClose}>Cancel</button>
                          ) : (
                            <button type="button" className="px-4 py-1.5 rounded-full text-[11px] font-medium border border-border-primary bg-button-bg text-button-text hover:border-text-muted transition-colors" onClick={() => setEditing(false)}>Cancel</button>
                          )}
                          <button type="button" className="px-4 py-1.5 rounded-full text-[11px] font-medium bg-accent border-none text-white hover:opacity-90 transition-opacity" onClick={handleSave}>{creatingDevice ? 'Add' : 'Save'}</button>
                        </div>
                      </div>
                    ) : (
                      device && (
                        <div className="space-y-4">
                          <div className="space-y-1.5">
                            <div className="flex justify-between px-3 py-2 bg-bg-secondary rounded-lg">
                              <span className="text-[11px] text-text-muted">Name</span>
                              <span className="text-[11px] text-text-primary font-medium">{device.name}</span>
                            </div>
                            <div className="flex justify-between px-3 py-2 bg-bg-secondary rounded-lg">
                              <span className="text-[11px] text-text-muted">Product</span>
                              <span className="text-[11px] text-text-primary font-medium">{device.productName}</span>
                            </div>
                            <div className="flex justify-between px-3 py-2 bg-bg-secondary rounded-lg">
                              <span className="text-[11px] text-text-muted">Size</span>
                              <span className="text-[11px] text-text-primary font-medium">{device.uSize}U</span>
                            </div>
                            <div className="flex justify-between px-3 py-2 bg-bg-secondary rounded-lg">
                              <span className="text-[11px] text-text-muted">Type</span>
                              <span className="text-[11px] text-text-primary font-medium capitalize">{device.type}</span>
                            </div>
                            {device.system && (
                              <>
                                <div className="flex justify-between px-3 py-2 bg-bg-secondary rounded-lg">
                                  <span className="text-[11px] text-text-muted">User</span>
                                  <span className="text-[11px] text-text-primary font-medium">{device.system.user || '---'}</span>
                                </div>
                                <div className="flex justify-between px-3 py-2 bg-bg-secondary rounded-lg">
                                  <span className="text-[11px] text-text-muted">Status</span>
                                  <span className={`text-[11px] font-medium capitalize ${
                                    device.system.status === 'active' ? 'text-status-green-text' :
                                    device.system.status === 'planning' ? 'text-status-amber-text' :
                                    'text-text-muted'
                                  }`}>{device.system.status}</span>
                                </div>
                              </>
                            )}
                          </div>
                          <div className="flex gap-2 pt-2">
                            <button type="button" className="px-4 py-1.5 rounded-full text-[11px] font-medium border border-status-red-text text-status-red-text hover:bg-status-red-bg transition-colors" onClick={handleDelete}>Delete</button>
                            <div className="flex-1" />
                            <button type="button" className="px-4 py-1.5 rounded-full text-[11px] font-medium border border-border-primary bg-button-bg text-button-text hover:border-text-muted transition-colors" onClick={() => setEditing(true)}>Edit</button>
                          </div>
                        </div>
                      )
                    )}
                  </div>
                )}
                {!creatingDevice && isSystem && activeTab === 'system' && selectedDeviceId && <div id="tabpanel-system" role="tabpanel" aria-labelledby="tab-system"><SystemTab deviceId={selectedDeviceId} /></div>}
              </ScrollArea.Viewport>
              <ScrollArea.Scrollbar orientation="vertical" className="flex touch-none select-none p-0.5 transition-colors w-2.5 hover:bg-bg-secondary">
                <ScrollArea.Thumb className="relative flex-1 rounded-full bg-border-primary" />
              </ScrollArea.Scrollbar>
            </ScrollArea.Root>
          </>
        )}
      </div>
    </>
  );
}
