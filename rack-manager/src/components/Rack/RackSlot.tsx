import { useSortable, type AnimateLayoutChanges } from '@dnd-kit/sortable';
import type { Device } from '../../types';
import { DeviceSVG } from '../SVG/generator';
import './RackPanel.css';

// Disable layout animations entirely — prevents non-dragged items from
// doing a jarring transition when a multi-U device moves past them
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

  // Only use translate, never scale — prevents stretching during drag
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
      className={`rack-device ${isSelected ? 'selected' : ''}`}
      onClick={onClick}
      {...attributes}
      {...listeners}
    >
      <DeviceSVG name={device.name} productName={device.productName} uSize={device.uSize} />
    </div>
  );
}

// Standalone component for the drag overlay — only the SVG
export function RackSlotOverlay({ device }: { device: Device }) {
  return (
    <div className="drag-overlay-item">
      <DeviceSVG name={device.name} productName={device.productName} uSize={device.uSize} />
    </div>
  );
}
