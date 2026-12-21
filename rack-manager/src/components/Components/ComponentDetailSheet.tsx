import { useState, useEffect } from 'react';
import { useStore } from '../../store/store';
import { getComponentTypeIcon } from './component-icons';
import { DetailPanel } from '../DetailPanel';
import { inputCls, selectCls, labelCls, btn, btnPrimary, btnDanger } from '../ui';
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
  const addComponent = useStore((s) => s.addComponent);
  const updateComponent = useStore((s) => s.updateComponent);
  const removeComponent = useStore((s) => s.removeComponent);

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

  return (
    <DetailPanel
      open={isOpen}
      suppressAnimation={suppressAnimation}
      title={creatingComponent ? 'Add Component' : (component?.name || 'Component Details')}
      subtitle={component && (
        <div className="flex items-center gap-1.5 mt-0.5">
          <span className="text-text-muted">{getComponentTypeIcon(component.type)}</span>
          <span className="text-[11px] text-text-muted">{component.type}</span>
        </div>
      )}
      noun="component"
      onClose={handleClose}
      footer={
        <div className="flex gap-2">
          {!creatingComponent && <button type="button" className={btnDanger} onClick={handleDelete}>Delete</button>}
          <div className="flex-1" />
          <button type="button" className={btn} onClick={handleClose}>Cancel</button>
          <button type="button" className={btnPrimary} onClick={handleSave}>{creatingComponent ? 'Add' : 'Save'}</button>
        </div>
      }
    >
      {isOpen && (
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
          </div>
        </div>
      )}
    </DetailPanel>
  );
}
