import { SVG_W, U_H } from './rack-constants';

interface GhostPlaceholderProps {
  uSize: number;
  deviceName: string;
}

export function GhostPlaceholder({ uSize, deviceName }: GhostPlaceholderProps) {
  return (
    <div
      className="rounded-sm border-2 border-dashed border-accent bg-accent/10 flex items-center justify-center"
      style={{ aspectRatio: `${SVG_W} / ${uSize * U_H}` }}
    >
      <span className="text-accent text-[11px] font-medium">{deviceName} ({uSize}U)</span>
    </div>
  );
}
