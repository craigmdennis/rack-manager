interface Props {
  width: number;
  height: number;
  name: string;
}

export function PatchPanelSVG({ width, height, name }: Props) {
  const portCount = 24;
  const portsPerRow = 12;
  const rows = Math.ceil(portCount / portsPerRow);
  const portW = 8;
  const portH = rows > 1 ? 6 : Math.min(height - 8, 16);
  const portGap = 2;
  const totalPortsWidth = portsPerRow * (portW + portGap) - portGap;
  const sideOffset = (width - totalPortsWidth) / 2;

  return (
    <svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="xMidYMid meet">
      <rect x="0" y="0" width={width} height={height} rx="2" fill="#e8e8e8" stroke="#bbb" strokeWidth="1" />
      {Array.from({ length: portCount }, (_, i) => {
        const row = Math.floor(i / portsPerRow);
        const col = i % portsPerRow;
        const x = sideOffset + col * (portW + portGap);
        const y = 4 + row * (portH + 2);
        return (
          <rect key={i} x={x} y={y} width={portW} height={portH} rx="1" fill="#ccc" stroke="#aaa" strokeWidth="0.5" />
        );
      })}
      <text x={width / 2} y={height / 2 + 3} fill="#999" fontSize="7" fontFamily="system-ui" textAnchor="middle">
        {name.toUpperCase()}
      </text>
    </svg>
  );
}
