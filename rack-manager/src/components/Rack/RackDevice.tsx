import type { Device } from '../../types';
import { DeviceSVG } from '../SVG/generator';

interface RackDeviceProps {
  device: Device;
  isSelected: boolean;
  onClick: () => void;
}

export function RackDevice({ device, isSelected, onClick }: RackDeviceProps) {
  const isShelf = device.type === 'shelf';

  return (
    <div
      className={`select-none [-webkit-touch-callout:none] [&_svg]:block [&_svg]:w-full [&_svg]:h-auto rounded-sm ${isSelected ? 'outline-2 outline-accent -outline-offset-1 shadow-[0_0_12px_var(--accent-glow)]' : ''}`}
      style={{ cursor: 'grab' }}
      aria-label={`${device.name} - ${device.productName}, ${device.uSize}U`}
      onClick={onClick}
    >
      <div className={`overflow-hidden rounded-sm ${isShelf ? 'shadow-[inset_0_-3px_0_0_rgba(0,0,0,0.10)]' : 'shadow-[inset_0_0_0_1px_rgba(0,0,0,0.10)]'}`}>
        <DeviceSVG name={device.name} productName={device.productName} uSize={device.uSize} />
      </div>
    </div>
  );
}
