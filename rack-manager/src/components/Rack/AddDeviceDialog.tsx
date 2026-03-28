import { useState } from 'react';
import { Dialog } from 'radix-ui';
import { useStore } from '../../store/store';
import type { DeviceType } from '../../types';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function AddDeviceDialog({ open, onOpenChange }: Props) {
  const { rack, devices, addDevice } = useStore();
  const [name, setName] = useState('');
  const [productName, setProductName] = useState('');
  const [type, setType] = useState<DeviceType>('utility');
  const [uSize, setUSize] = useState(1);
  const [isSystem, setIsSystem] = useState(false);
  const [user, setUser] = useState('Craig');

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

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    const id = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/-+$/, '');
    const startU = findFirstAvailableU();
    if (startU === -1) return;
    addDevice(
      {
        id: `${id}-${Date.now()}`,
        name: name.trim(),
        productName: productName.trim() || name.trim(),
        type: isSystem ? 'system' : type,
        uSize,
        system: isSystem
          ? { user, status: 'planning', components: { cpu: null, gpu: null, motherboard: null, ram: null, psu: null, cooler: null, storage: null }, peripherals: [], budget: null, spent: null, budgetItems: [] }
          : null,
      },
      startU
    );
    setName(''); setProductName(''); setUSize(1); setIsSystem(false);
    onOpenChange(false);
  }

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 bg-black/50 z-[100]" />
        <Dialog.Content className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-bg-card border border-border-primary rounded-2xl p-6 min-w-[360px] max-w-[calc(100vw-32px)] shadow-md z-[101] max-sm:min-w-0 max-sm:w-[calc(100vw-32px)]">
          <Dialog.Title className="mb-4 text-base font-semibold">Add Device</Dialog.Title>
          <form onSubmit={handleSubmit}>
            <div className="mb-3">
              <label htmlFor="device-name" className="block text-[11px] uppercase tracking-wide text-text-muted mb-1">Name</label>
              <input id="device-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Gaming PC" autoFocus className="w-full px-2.5 py-2 bg-bg-input border border-border-primary rounded-lg text-text-primary text-[13px] focus:outline-none focus:border-accent" />
            </div>
            <div className="mb-3">
              <label htmlFor="device-product" className="block text-[11px] uppercase tracking-wide text-text-muted mb-1">Product Name</label>
              <input id="device-product" value={productName} onChange={(e) => setProductName(e.target.value)} placeholder="e.g. Silverstone RM44 4U" className="w-full px-2.5 py-2 bg-bg-input border border-border-primary rounded-lg text-text-primary text-[13px] focus:outline-none focus:border-accent" />
            </div>
            <div className="mb-3">
              <label htmlFor="device-usize" className="block text-[11px] uppercase tracking-wide text-text-muted mb-1">U Size</label>
              <input id="device-usize" type="number" min="1" max="25" value={uSize} onChange={(e) => setUSize(Number(e.target.value))} className="w-full px-2.5 py-2 bg-bg-input border border-border-primary rounded-lg text-text-primary text-[13px] focus:outline-none focus:border-accent" />
            </div>
            <div className="mb-3">
              <label className="flex items-center gap-1.5 text-[13px] text-text-primary">
                <input type="checkbox" checked={isSystem} onChange={(e) => setIsSystem(e.target.checked)} />
                This is a computer system
              </label>
            </div>
            {isSystem ? (
              <div className="mb-3">
                <label htmlFor="device-user" className="block text-[11px] uppercase tracking-wide text-text-muted mb-1">User</label>
                <input id="device-user" value={user} onChange={(e) => setUser(e.target.value)} placeholder="e.g. Craig" className="w-full px-2.5 py-2 bg-bg-input border border-border-primary rounded-lg text-text-primary text-[13px] focus:outline-none focus:border-accent" />
              </div>
            ) : (
              <div className="mb-3">
                <label htmlFor="device-type" className="block text-[11px] uppercase tracking-wide text-text-muted mb-1">Type</label>
                <select id="device-type" value={type} onChange={(e) => setType(e.target.value as DeviceType)} className="w-full px-2.5 py-2 bg-bg-input border border-border-primary rounded-lg text-text-primary text-[13px] focus:outline-none focus:border-accent">
                  <option value="utility">Utility</option>
                  <option value="network">Network</option>
                  <option value="power">Power</option>
                  <option value="cooling">Cooling</option>
                  <option value="storage">Storage</option>
                </select>
              </div>
            )}
            <div className="flex gap-2 justify-end mt-4">
              <Dialog.Close asChild>
                <button type="button" className="px-4 py-2 rounded-full text-xs font-medium border border-border-primary bg-button-bg text-button-text hover:border-text-muted transition-colors">Cancel</button>
              </Dialog.Close>
              <button type="submit" className="px-4 py-2 rounded-full text-xs font-medium bg-accent border-none text-white hover:opacity-90 transition-opacity">Add</button>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
