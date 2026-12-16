import { useState, useEffect, useMemo, useRef } from 'react';
import { ScrollArea } from 'radix-ui';
import { useStore } from '../../store/store';
import { templateKey } from '../../store/migrate';
import { SystemTab } from './SystemTab';
import type { DeviceType, SystemStatus, SvgTemplate } from '../../types';
import { CloseIcon } from '../icons';
import { fitsAt, firstFit, racked, labelU } from '../../lib/rack-layout';
import { matchTemplate } from '../SVG/matcher';
import { BUILT_IN_TEMPLATES } from '../SVG/templates';
import { DeviceSVG, GeneratedSVG } from '../SVG/generator';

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
  const templates = useStore((s) => s.templates);
  const saveTemplate = useStore((s) => s.saveTemplate);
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
  // Front-panel drawing. Until the user picks one, a new device follows its product name.
  const [templateId, setTemplateId] = useState<string | null>(null);
  const [templatePicked, setTemplatePicked] = useState(false);
  const [generated, setGenerated] = useState<SvgTemplate | null>(null); // not saved until the device is
  const [generating, setGenerating] = useState(false);
  const [photo, setPhoto] = useState<File | null>(null); // kept only in this form; the server never stores it
  const photoUrl = useMemo(() => (photo ? URL.createObjectURL(photo) : null), [photo]);
  useEffect(() => () => { if (photoUrl) URL.revokeObjectURL(photoUrl); }, [photoUrl]);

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
        setTemplateId(dev.templateId);
        setTemplatePicked(true);
        setGenerated(null);
        setPhoto(null);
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
      setTemplateId(null);
      setTemplatePicked(false);
      setGenerated(null);
      setPhoto(null);
      setEditing(true);
      setActiveTab('device');
      setError(null);
      setShowCompactPrompt(false);
    }
  }, [creatingDevice]);

  const layout = racked(devices);
  const shownTemplateId = templatePicked ? templateId : matchTemplate(productName || name);

  const cancelGeneration = useRef<AbortController | null>(null);
  async function handleGenerate() {
    if (!photo) return;
    setError(null);
    setGenerating(true);
    const cancel = new AbortController();
    cancelGeneration.current = cancel;
    try {
      if (photo.size > 5 * 1024 * 1024) throw new Error('The photo is larger than 5 MB');
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = () => reject(new Error('The photo could not be read'));
        reader.readAsDataURL(photo);
      });
      const res = await fetch('/api/templates/generate', {
        signal: cancel.signal,
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productName: productName.trim() || name.trim(), uSize, image: { mediaType: photo.type, data: dataUrl.slice(dataUrl.indexOf(',') + 1) } }),
      });
      const body = await res.json().catch(() => ({})) as { svg?: string; error?: string };
      if (!res.ok || !body.svg) throw new Error(body.error || `Generation failed (${res.status})`);
      const template: SvgTemplate = {
        id: `generated-${Date.now()}`,
        productName: productName.trim() || name.trim(),
        uSize,
        svg: body.svg,
        createdAt: new Date().toISOString(),
      };
      setGenerated(template);
      setTemplateId(template.id);
      setTemplatePicked(true);
    } catch (e) {
      if (!cancel.signal.aborted) setError(e instanceof Error ? e.message : 'Generation failed');
    } finally {
      setGenerating(false);
    }
  }

  function handleSave() {
    setError(null);
    setShowCompactPrompt(false);

    if (!name.trim()) {
      setError('Name is required');
      return;
    }
    // A generated SVG is drawn for one U size.
    const pending = generated && generated.id === shownTemplateId ? generated : null;
    const chosen = pending ?? (shownTemplateId ? templates[shownTemplateId] : undefined);
    if (chosen && chosen.uSize !== uSize) {
      setError(`The generated front panel is ${chosen.uSize}U. Generate a new one for ${uSize}U or pick another.`);
      return;
    }

    if (creatingDevice) {
      const totalFree = rack.totalU - layout.reduce((sum, d) => sum + d.uSize, 0);
      if (totalFree < uSize) {
        setError(`Not enough space -- need ${uSize}U but only ${totalFree}U free`);
        return;
      }

      let startU: number;
      if (creatingAtU != null) {
        if (!fitsAt(layout, rack.totalU, creatingAtU, uSize)) {
          setError(`${uSize}U device does not fit at U${creatingAtU}`);
          setShowCompactPrompt(true);
          return;
        }
        startU = creatingAtU;
      } else {
        const first = firstFit(layout, rack.totalU, uSize);
        if (first == null) {
          setError(`No contiguous ${uSize}U gap available`);
          setShowCompactPrompt(true);
          return;
        }
        startU = first;
      }

      const id = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/-+$/, '');
      const newId = `${id}-${Date.now()}`;
      if (pending) saveTemplate(pending);
      addDevice({
        id: newId,
        name: name.trim(),
        productName: productName.trim() || name.trim(),
        type: deviceIsSystem ? 'system' : deviceType,
        uSize,
        startU,
        templateId: shownTemplateId,
        system: deviceIsSystem ? { user: systemUser.trim(), status: systemStatus } : null,
      });
      stopCreating();
      selectDevice(newId);
      return;
    }

    if (!device) return;
    if (device.startU != null && !fitsAt(layout, rack.totalU, device.startU, uSize, device.id)) {
      setError(`${uSize}U does not fit at U${labelU(rack.totalU, device.startU, device.uSize)}. Move the device or free the space below it first.`);
      return;
    }
    if (pending) saveTemplate(pending);
    updateDevice(device.id, {
      name: name.trim(),
      productName: productName.trim() || name.trim(),
      uSize,
      type: deviceIsSystem ? 'system' : deviceType,
      templateId: shownTemplateId,
      system: deviceIsSystem ? { user: systemUser.trim(), status: systemStatus } : null,
    });
    setEditing(false);
  }

  // Storage keeps the device, its components and its game assignments; only the rack position goes.
  function handleToggleRacked() {
    if (!device) return;
    setError(null);
    setShowCompactPrompt(false);
    if (device.startU != null) return updateDevice(device.id, { startU: null });
    const startU = firstFit(layout, rack.totalU, device.uSize);
    if (startU == null) {
      setError(`No contiguous ${device.uSize}U gap available`);
      setShowCompactPrompt(true);
      return;
    }
    updateDevice(device.id, { startU });
  }

  function handleDelete() {
    if (device && confirm(`Delete "${device.name}" permanently? Its components become unassigned. To keep it, use "Remove from rack" instead.`)) {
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
  const selectCls = `${inputCls} pr-8 cursor-pointer`; // the caret comes from the select rule in index.css
  const labelCls = "block text-[10px] uppercase tracking-wide text-text-muted mb-0.5";

  const tabs: { id: TabId; label: string; show: boolean }[] = [
    { id: 'system', label: 'System', show: !creatingDevice && isSystem },
    { id: 'device', label: 'Device', show: true },
  ];

  const errorBox = error && (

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
  );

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
              : 'translate-y-full md:translate-y-0 md:translate-x-[calc(100%+32px)]'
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
                    {/* The drawing, first in the panel: the saved one when viewing, the pending one when editing. */}
                    {(editing || device) && (
                      <div className="mb-4 rounded-sm overflow-hidden [&_svg]:block [&_svg]:w-full [&_svg]:h-auto">
                        {!editing && device
                          ? <DeviceSVG name={device.name} productName={device.productName} uSize={device.uSize} templateId={device.templateId} />
                          : generated && generated.id === shownTemplateId
                            ? <GeneratedSVG svg={generated.svg} name={name || generated.productName} />
                            : <DeviceSVG name={name || 'Name'} productName={productName || name || 'Product'} uSize={uSize} templateId={shownTemplateId} />}
                      </div>
                    )}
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
                        <div>
                          <label className={labelCls}>Front Panel</label>
                          {/* Two ways to set the drawing: pick one, or generate one. The drawing at the top of the panel shows the result of either. */}
                          <div className="rounded-lg border border-border-secondary p-2.5">
                            <select
                              aria-label="Choose a front panel drawing"
                              value={shownTemplateId ?? ''}
                              onChange={(e) => { setTemplateId(e.target.value || null); setTemplatePicked(true); setError(null); }}
                              className={selectCls}
                            >
                              <option value="">Generic</option>
                              {Object.entries(BUILT_IN_TEMPLATES).map(([id, t]) => <option key={id} value={id}>{t.label}</option>)}
                              {/* A pending drawing replaces the stored one of the same product when saved, so only the pending one is listed. */}
                              {[...Object.values(templates).filter((t) => !generated || (t.id !== generated.id && templateKey(t) !== templateKey(generated))), ...(generated ? [generated] : [])]
                                .filter((t) => t.uSize === uSize)
                                .map((t) => <option key={t.id} value={t.id}>{t.productName}</option>)}
                            </select>
                            <div className="flex items-center gap-2 my-2.5 text-[10px] uppercase tracking-wide text-text-muted" aria-hidden="true">
                              <span className="h-px flex-1 bg-border-secondary" />or<span className="h-px flex-1 bg-border-secondary" />
                            </div>
                            <div className="flex">
                              <input
                                key={photo ? 'chosen' : 'empty'} // remounts to clear the file name when the form resets
                                type="file"
                                accept="image/png,image/jpeg,image/webp,image/gif"
                                aria-label="Photo of the front panel for Claude to copy"
                                onChange={(e) => { setPhoto(e.target.files?.[0] ?? null); setError(null); }}
                                className="min-w-0 flex-1 self-center text-[11px] text-text-muted file:mr-2 file:px-3 file:py-1.5 file:rounded-full file:border file:border-solid file:border-border-primary file:bg-button-bg file:text-button-text file:text-[11px] file:font-medium file:cursor-pointer"
                              />
                            </div>
                            {photoUrl && <img src={photoUrl} alt="Photo for Claude to copy" className="mt-2.5 w-full max-h-40 object-contain rounded bg-bg-secondary" />}
                            {photo && !generating && (
                                <button
                                  type="button"
                                  disabled={!(productName.trim() || name.trim())}
                                  className="mt-2.5 px-3 py-1.5 rounded-full text-[11px] font-medium border border-border-primary bg-button-bg text-button-text hover:border-text-muted transition-colors disabled:opacity-50"
                                  onClick={handleGenerate}
                                >
                                  Generate with Claude
                                </button>
                            )}
                            {generating && (
                              <div role="status" className="mt-2.5 flex items-center gap-2 text-[11px] text-text-muted">
                                <span aria-hidden="true" className="size-3 rounded-full border-2 border-border-primary border-t-accent animate-spin" />
                                Generating the drawing...
                                <button type="button" className="ml-auto bg-transparent p-0 text-[11px] text-text-muted underline hover:text-text-primary" onClick={() => cancelGeneration.current?.abort()}>
                                  Cancel
                                </button>
                              </div>
                            )}
                          </div>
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
                              <span className="text-[11px] text-text-muted">Location</span>
                              <span className="text-[11px] text-text-primary font-medium">{device.startU != null ? `Rack, U${labelU(rack.totalU, device.startU, device.uSize)}` : 'In storage'}</span>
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

            {/* Actions stay visible while the content above scrolls */}
            {(activeTab === 'device' || creatingDevice) && (editing || device) && (
              <div className="px-5 py-3 shrink-0 border-t border-border-secondary bg-bg-card space-y-2">
                {errorBox}
                <div className="flex gap-2">
                  {editing ? (
                    <>
                      <div className="flex-1" />
                      {creatingDevice ? (
                        <button type="button" className="px-4 py-1.5 rounded-full text-[11px] font-medium border border-border-primary bg-button-bg text-button-text hover:border-text-muted transition-colors" onClick={handleClose}>Cancel</button>
                      ) : (
                        <button type="button" className="px-4 py-1.5 rounded-full text-[11px] font-medium border border-border-primary bg-button-bg text-button-text hover:border-text-muted transition-colors" onClick={() => setEditing(false)}>Cancel</button>
                      )}
                      <button type="button" className="px-4 py-1.5 rounded-full text-[11px] font-medium bg-accent border-none text-white hover:opacity-90 transition-opacity" onClick={handleSave}>{creatingDevice ? 'Add' : 'Save'}</button>
                    </>
                  ) : device && (
                    <>
                      <button type="button" className="px-4 py-1.5 rounded-full text-[11px] font-medium border border-status-red-text text-status-red-text hover:bg-status-red-bg transition-colors" onClick={handleDelete}>Delete</button>
                      <div className="flex-1" />
                      <button type="button" className="px-4 py-1.5 rounded-full text-[11px] font-medium border border-border-primary bg-button-bg text-button-text hover:border-text-muted transition-colors" onClick={handleToggleRacked}>{device.startU != null ? 'Remove from rack' : 'Add to rack'}</button>
                      <button type="button" className="px-4 py-1.5 rounded-full text-[11px] font-medium border border-border-primary bg-button-bg text-button-text hover:border-text-muted transition-colors" onClick={() => setEditing(true)}>Edit</button>
                    </>
                  )}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </>
  );
}
