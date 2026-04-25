import { useState, useEffect } from 'react';
import { ScrollArea } from 'radix-ui';
import { useStore } from '../../store/store';
import { getComponentTypeIcon } from './component-icons';
import { CloseIcon } from '../icons';
import { useCachedImage } from '../../lib/useCachedImage';
import { deleteCached } from '../../lib/image-cache';
import { ComponentImage } from './ComponentImage';

export function ComponentDetailSheet({ suppressAnimation }: { suppressAnimation?: boolean }) {
  const selectedComponentId = useStore((s) => s.selectedComponentId);
  const selectComponent = useStore((s) => s.selectComponent);
  const creatingComponent = useStore((s) => s.creatingComponent);
  const creatingComponentSystemId = useStore((s) => s.creatingComponentSystemId);
  const creatingComponentType = useStore((s) => s.creatingComponentType);
  const stopCreating = useStore((s) => s.stopCreating);
  const components = useStore((s) => s.components);
  const devices = useStore((s) => s.devices);
  const { addComponent, updateComponent, removeComponent } = useStore();

  const component = selectedComponentId ? components[selectedComponentId] : null;
  const isOpen = !!selectedComponentId || creatingComponent;

  const [name, setName] = useState('');
  const [type, setType] = useState('');
  const [priceSek, setPriceSek] = useState('');
  const [owned, setOwned] = useState(false);
  const [systemId, setSystemId] = useState<string | null>(null);
  const [imageUrl, setImageUrl] = useState('');
  const trimmedImageUrl = imageUrl.trim();
  const previewUrl = /^https?:\/\//i.test(trimmedImageUrl) ? trimmedImageUrl : null;
  const cached = useCachedImage(previewUrl);

  const existingTypes = [...new Set(Object.values(components).map((c) => c.type).filter(Boolean))].sort();
  const allSystems = Object.values(devices).filter((d) => d.type === 'system');

  // Populate form when selecting an existing component
  useEffect(() => {
    if (selectedComponentId) {
      const c = components[selectedComponentId];
      if (c) {
        setName(c.name);
        setType(c.type);
        setPriceSek(c.priceSek?.toString() || '');
        setOwned(c.owned);
        setSystemId(c.systemId);
        setImageUrl(c.imageUrl || '');
      }
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedComponentId]);

  // Reset form for creating mode
  useEffect(() => {
    if (creatingComponent) {
      setName('');
      setType(creatingComponentType ?? '');
      setPriceSek('');
      setOwned(false);
      setSystemId(creatingComponentSystemId);
      setImageUrl('');
    }
  }, [creatingComponent, creatingComponentSystemId, creatingComponentType]);

  function handleSave() {
    if (!name.trim()) return;

    const newImageUrl = trimmedImageUrl || null;
    if (component && component.imageUrl && component.imageUrl !== newImageUrl) {
      deleteCached(component.imageUrl).catch(() => {});
    }

    const componentData = {
      name: name.trim(),
      type: type.trim() || 'Other',
      priceSek: priceSek ? parseInt(priceSek, 10) : null,
      owned,
      systemId,
      imageUrl: newImageUrl,
    };

    if (creatingComponent) {
      const id = `comp-${Date.now()}`;
      addComponent({ id, ...componentData });
      stopCreating();
      selectComponent(null);
      return;
    }

    if (!component) return;
    updateComponent(component.id, componentData);
    selectComponent(null);
  }

  function handleDelete() {
    if (component && confirm(`Remove "${component.name}" from the catalog?`)) {
      if (component.imageUrl) deleteCached(component.imageUrl).catch(() => {});
      removeComponent(component.id);
      selectComponent(null);
    }
  }

  function handleClose() {
    if (creatingComponent) {
      stopCreating();
    } else {
      selectComponent(null);
    }
  }

  const inputCls = "w-full px-2.5 py-1.5 bg-bg-input border border-border-primary rounded-lg text-text-primary text-[12px] focus:outline-none focus:border-accent";
  const selectCls = `${inputCls} appearance-none bg-[length:16px_16px] bg-[position:right_8px_center] bg-no-repeat bg-[url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%236b7280' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E")] pr-8`;
  const labelCls = "block text-[10px] uppercase tracking-wide text-text-muted mb-0.5";

  const panelTitle = creatingComponent ? 'Add Component' : (component?.name || 'Component Details');

  return (
    <>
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
              : 'translate-y-full md:translate-y-0 md:translate-x-full'
        } ${!isOpen && !suppressAnimation ? 'pointer-events-none' : ''}`}
        role="complementary"
        aria-label={panelTitle}
      >
        {isOpen && (
          <>
            <div className="flex items-center justify-center px-4 pt-3 pb-2 shrink-0 relative md:hidden">
              <div className="w-9 h-1 rounded-full bg-text-faint" />
            </div>

            <div className="hidden md:flex items-center justify-between px-5 h-14 shrink-0 border-b border-border-secondary">
              <div>
                <span className="text-sm font-semibold text-text-primary">{panelTitle}</span>
                {component && (
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <span className="text-text-muted">{getComponentTypeIcon(component.type)}</span>
                    <span className="text-[11px] text-text-muted">{component.type}</span>
                  </div>
                )}
              </div>
              <button type="button" aria-label="Close component details" className="w-8 h-8 text-text-muted flex items-center justify-center rounded-lg hover:text-text-primary hover:bg-bg-secondary transition-colors" onClick={handleClose}><CloseIcon /></button>
            </div>

            <button type="button" aria-label="Close component details" className="md:hidden absolute top-1.5 right-3 w-9 h-9 text-text-muted flex items-center justify-center z-10 hover:text-text-primary transition-colors" onClick={handleClose}><CloseIcon size={20} /></button>

            <ScrollArea.Root className="flex-1 min-h-0">
              <ScrollArea.Viewport className="h-full w-full">
                <div className="p-5">
                  <div className="space-y-3">
                    <div className="flex items-start gap-3">
                      <ComponentImage imageUrl={previewUrl} size={80} className="rounded-lg" />
                      <div className="flex-1 min-w-0">
                        <label className={labelCls}>Image URL</label>
                        <input value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} className={inputCls} placeholder="https://..." />
                        {previewUrl && cached.error && (
                          <p className="text-[10px] text-status-amber-text mt-1">Could not fetch — using direct URL</p>
                        )}
                      </div>
                    </div>
                    <div><label className={labelCls}>Name</label><input value={name} onChange={(e) => setName(e.target.value)} autoFocus className={inputCls} placeholder="e.g. ASUS TUF RTX 3070" /></div>
                    <div>
                      <label className={labelCls}>Type</label>
                      <input value={type} onChange={(e) => setType(e.target.value)} className={inputCls} list="component-types" placeholder="e.g. GPU, CPU, RAM" />
                      <datalist id="component-types">
                        {existingTypes.map((t) => <option key={t} value={t} />)}
                      </datalist>
                    </div>
                    <div><label className={labelCls}>Price (SEK)</label><input type="number" min="0" step="1" value={priceSek} onChange={(e) => setPriceSek(e.target.value)} className={inputCls} placeholder="Optional" /></div>
                    <div>
                      <label className={labelCls}>System</label>
                      <select
                        value={systemId || ''}
                        onChange={(e) => setSystemId(e.target.value || null)}
                        className={selectCls}
                      >
                        <option value="">Unassigned</option>
                        {allSystems.map((d) => (
                          <option key={d.id} value={d.id}>{d.name}</option>
                        ))}
                      </select>
                    </div>
                    <div className="flex items-center gap-2">
                      <input type="checkbox" id="comp-owned" checked={owned} onChange={(e) => setOwned(e.target.checked)} className="accent-accent" />
                      <label htmlFor="comp-owned" className="text-xs text-text-primary cursor-pointer">Purchased</label>
                    </div>
                    <div className="flex gap-2 justify-end pt-2">
                      {!creatingComponent && (
                        <button type="button" className="px-4 py-1.5 rounded-full text-[11px] font-medium border border-status-red-text text-status-red-text hover:bg-status-red-bg transition-colors" onClick={handleDelete}>Delete</button>
                      )}
                      <div className="flex-1" />
                      <button type="button" className="px-4 py-1.5 rounded-full text-[11px] font-medium border border-border-primary bg-button-bg text-button-text hover:border-text-muted transition-colors" onClick={handleClose}>Cancel</button>
                      <button type="button" className="px-4 py-1.5 rounded-full text-[11px] font-medium bg-accent border-none text-white hover:opacity-90 transition-opacity" onClick={handleSave}>{creatingComponent ? 'Add' : 'Save'}</button>
                    </div>
                  </div>
                </div>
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
