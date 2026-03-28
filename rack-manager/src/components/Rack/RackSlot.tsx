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
    opacity: isDragging ? 0.4 : 1,
    zIndex: isDragging ? 10 : undefined,
    position: 'relative' as const,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`cursor-pointer overflow-hidden select-none [-webkit-touch-callout:none] [&_svg]:block [&_svg]:w-full [&_svg]:h-auto ${isSelected ? 'outline-2 outline-accent -outline-offset-1 rounded-sm shadow-[0_0_12px_var(--accent-glow)]' : ''}`}
      onClick={onClick}
      {...attributes}
      {...listeners}
    >
      <DeviceSVG name={device.name} productName={device.productName} uSize={device.uSize} />
    </div>
  );
}

export function RackSlotOverlay({ device }: { device: Device }) {
  return (
    <div className="rounded shadow-[0_4px_16px_rgba(0,0,0,0.25)] opacity-95 overflow-hidden pointer-events-none leading-none [&_svg]:block [&_svg]:w-full [&_svg]:h-auto">
      <DeviceSVG name={device.name} productName={device.productName} uSize={device.uSize} />
    </div>
  );
}
