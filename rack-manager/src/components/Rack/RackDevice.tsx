import { useDraggable } from '@dnd-kit/core';
import type { Device } from '../../types';
import { DeviceSVG } from '../SVG/generator';
import { useRackDnd } from './RackDndContext';

interface RackDeviceProps {
  device: Device;
  isSelected: boolean;
  onClick: () => void;
}

export function RackDevice({ device, isSelected, onClick }: RackDeviceProps) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: device.id,
  });

  const { draggedDeviceId } = useRackDnd();
  const isBeingDragged = draggedDeviceId === device.id;
  const isShelf = device.type === 'shelf';

  return (
    <div
      ref={setNodeRef}
      className={`select-none [-webkit-touch-callout:none] [&_svg]:block [&_svg]:w-full [&_svg]:h-auto rounded-sm ${isSelected && !isDragging ? 'outline-2 outline-accent -outline-offset-1 shadow-[0_0_12px_var(--accent-glow)]' : ''}`}
      style={{
        position: 'relative',
        cursor: isDragging ? 'grabbing' : 'grab',
      }}
      aria-label={`${device.name} - ${device.productName}, ${device.uSize}U`}
      onClick={onClick}
      {...attributes}
      {...listeners}
    >
      <div className={`overflow-hidden rounded-sm ${isBeingDragged ? 'invisible' : ''} ${isShelf ? 'shadow-[inset_0_-3px_0_0_rgba(0,0,0,0.10)]' : 'shadow-[inset_0_0_0_1px_rgba(0,0,0,0.10)]'}`}>
        <DeviceSVG name={device.name} productName={device.productName} uSize={device.uSize} />
      </div>
    </div>
  );
}

/** Overlay shown in the DragOverlay while dragging */
export function RackDeviceOverlay({ device, width }: { device: Device; width: number | null }) {
  const isShelf = device.type === 'shelf';
  return (
    <div style={{ width: width ?? undefined, cursor: 'grabbing' }}>
      <div className={`overflow-hidden rounded-sm pointer-events-none leading-none [&_svg]:block [&_svg]:w-full [&_svg]:h-auto ${isShelf ? 'shadow-[inset_0_-3px_0_0_rgba(0,0,0,0.10),0_4px_16px_rgba(0,0,0,0.25)]' : 'shadow-[inset_0_0_0_1px_rgba(0,0,0,0.10),0_4px_16px_rgba(0,0,0,0.25)]'}`}>
        <DeviceSVG name={device.name} productName={device.productName} uSize={device.uSize} />
      </div>
    </div>
  );
}
