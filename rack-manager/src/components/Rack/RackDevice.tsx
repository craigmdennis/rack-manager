import type { Device } from '../../types';
import { DeviceSVG } from '../SVG/generator';

interface RackDeviceProps {
  device: Device;
  dimmed: boolean; // another racked device is selected
}

export function RackDevice({ device, dimmed }: RackDeviceProps) {
  const isShelf = device.type === 'shelf' || device.templateId === 'shelf';

  return (
    <div
      className={`h-full select-none [-webkit-touch-callout:none] [&_svg]:block [&_svg]:w-full [&_svg]:h-full ${isShelf ? '' : 'rounded-sm'} transition-opacity duration-200 ${dimmed ? 'opacity-40 group-hover:opacity-100 group-focus-visible:opacity-100' : ''}`}
    >
      <div className={isShelf ? 'h-full' : 'h-full overflow-hidden rounded-sm shadow-[inset_0_0_0_1px_rgba(0,0,0,0.10),0_3px_4px_rgba(0,0,0,0.45)]'}>
        <DeviceSVG name={device.name} productName={device.productName} uSize={device.uSize} templateId={device.templateId} />
      </div>
    </div>
  );
}
