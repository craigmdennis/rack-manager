import { ScrollArea } from 'radix-ui';
import { useStore } from '../../store/store';
import { DeviceSVG } from '../SVG/generator';

/** Every device, in the rack or in storage. A row opens the device panel, which edits, deletes, and adds to or removes from the rack. */
export function DevicesView({ search }: { search: string }) {
  const devices = useStore((s) => s.devices);
  const selectedDeviceId = useStore((s) => s.selectedDeviceId);
  const selectDevice = useStore((s) => s.selectDevice);
  const startCreatingDevice = useStore((s) => s.startCreatingDevice);

  const all = Object.values(devices).sort((a, b) => (a.startU ?? Infinity) - (b.startU ?? Infinity) || a.name.localeCompare(b.name));
  const q = search.trim().toLowerCase();
  const filtered = q ? all.filter((d) => d.name.toLowerCase().includes(q) || d.productName.toLowerCase().includes(q)) : all;

  return (
    <ScrollArea.Root className="flex-1 min-h-0">
      <ScrollArea.Viewport className="h-full w-full">
        <div className="px-5 pt-14 pb-20 max-w-3xl">
          <div className="flex justify-between items-center mb-4">
            <span className="text-[10px] uppercase tracking-widest text-text-muted">
              {q ? `${filtered.length}/${all.length}` : all.length} Devices
            </span>
            <button type="button" className="px-4 py-1.5 bg-accent border-none rounded-full text-white text-[11px] font-semibold hover:opacity-90 transition-opacity" onClick={() => startCreatingDevice()}>+ Add Device</button>
          </div>
          <ul className="space-y-1.5">
            {filtered.map((d) => (
              <li key={d.id}>
                <button
                  type="button"
                  aria-pressed={selectedDeviceId === d.id}
                  className={`w-full flex items-center gap-4 px-3 py-2 rounded-lg bg-bg-secondary text-left hover:bg-bg-card transition-colors focus-visible:outline-2 focus-visible:outline-accent ${selectedDeviceId === d.id ? 'bg-bg-card' : ''}`}
                  onClick={() => selectDevice(d.id)}
                >
                  <span className="w-40 shrink-0 rounded-sm overflow-hidden [&_svg]:block [&_svg]:w-full [&_svg]:h-auto" aria-hidden="true">
                    <DeviceSVG name={d.name} productName={d.productName} uSize={d.uSize} templateId={d.templateId} />
                  </span>
                  <span className="flex-1 min-w-0">
                    <span className="block text-[12px] font-medium text-text-primary truncate">{d.name}</span>
                    <span className="block text-[11px] text-text-muted truncate">{d.productName} · {d.uSize}U</span>
                  </span>
                  <span className="text-[11px] text-text-muted shrink-0">{d.startU != null ? `Rack, U${d.startU}` : 'In storage'}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </ScrollArea.Viewport>
      <ScrollArea.Scrollbar orientation="vertical" className="flex touch-none select-none p-0.5 transition-colors w-2.5 hover:bg-bg-secondary">
        <ScrollArea.Thumb className="relative flex-1 rounded-full bg-border-primary" />
      </ScrollArea.Scrollbar>
    </ScrollArea.Root>
  );
}
