import { useSortable, type AnimateLayoutChanges } from '@dnd-kit/sortable';
import type { Device } from '../../types';
import { DeviceSVG } from '../SVG/generator';

const noLayoutAnimation: AnimateLayoutChanges = () => false;

interface Props {
  device: Device;
  isSelected: boolean;
  onClick: () => void;
}

export function RackSlotComponent({ device, isSelected, onClick }: Props) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useSortable({
    id: device.id,
    animateLayoutChanges: noLayoutAnimation,
  });

  const style: React.CSSProperties = {
    transform: transform
      ? `translate3d(${Math.round(transform.x)}px, ${Math.round(transform.y)}px, 0)`
      : undefined,
    transition: isDragging ? 'none' : undefined,
    zIndex: isDragging ? 50 : undefined,
    position: 'relative' as const,
    cursor: isDragging ? 'grabbing' : 'grab',
  };

  const isShelf = device.type === 'shelf';

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`select-none [-webkit-touch-callout:none] [&_svg]:block [&_svg]:w-full [&_svg]:h-auto rounded-sm ${isSelected && !isDragging ? 'outline-2 outline-accent -outline-offset-1 shadow-[0_0_12px_var(--accent-glow)]' : ''}`}
      aria-label={`${device.name} - ${device.productName}, ${device.uSize}U`}
      onClick={onClick}
      {...attributes}
      {...listeners}
    >
      <div className={`overflow-hidden rounded-sm ${isDragging ? 'opacity-40' : ''} ${isShelf ? 'shadow-[inset_0_-3px_0_0_rgba(0,0,0,0.10)]' : 'shadow-[inset_0_0_0_1px_rgba(0,0,0,0.10)]'}`}>
        <DeviceSVG name={device.name} productName={device.productName} uSize={device.uSize} />
      </div>
    </div>
  );
}

export function RackSlotOverlay({ device, width }: { device: Device; width: number | null }) {
  const isShelf = device.type === 'shelf';
  return (
    <div style={{ width: width ?? undefined, cursor: 'grabbing' }}>
      <div className={`overflow-hidden rounded-sm pointer-events-none leading-none [&_svg]:block [&_svg]:w-full [&_svg]:h-auto ${isShelf ? 'shadow-[inset_0_-3px_0_0_rgba(0,0,0,0.10),0_4px_16px_rgba(0,0,0,0.25)]' : 'shadow-[inset_0_0_0_1px_rgba(0,0,0,0.10),0_4px_16px_rgba(0,0,0,0.25)]'}`}>
        <DeviceSVG name={device.name} productName={device.productName} uSize={device.uSize} />
      </div>
    </div>
  );
}
