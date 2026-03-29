interface Props {
  width: number;
  height: number;
  name: string;
}

// Standardized RJ45 port dimensions
const PORT_W = 8;
const PORT_H = 6;
const PORT_GAP_X = 2;
const PORT_GAP_Y = 2;

export function PatchPanelSVG({ width, height, name }: Props) {
  const portCount = 24;
  const portsPerRow = 12;
  const rows = Math.ceil(portCount / portsPerRow);
  const gridW = portsPerRow * (PORT_W + PORT_GAP_X) - PORT_GAP_X;
  const gridH = rows * (PORT_H + PORT_GAP_Y) - PORT_GAP_Y;
  const sideOffset = (width - gridW) / 2;
  const topOffset = (height - gridH) / 2;

  return (
    <svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="xMidYMid meet" role="img" aria-label={name}>
      <title>{name}</title>
      <rect x="0" y="0" width={width} height={height} fill="#e8e8e8" />
      {Array.from({ length: portCount }, (_, i) => {
        const row = Math.floor(i / portsPerRow);
        const col = i % portsPerRow;
        const x = sideOffset + col * (PORT_W + PORT_GAP_X);
        const y = topOffset + row * (PORT_H + PORT_GAP_Y);
        return (
          <rect key={i} x={x} y={y} width={PORT_W} height={PORT_H} fill="#ccc" stroke="#aaa" strokeWidth="0.5" />
        );
      })}
      <text x={width / 2} y={height / 2 + 3} fill="#999" fontSize="7" fontFamily="system-ui" textAnchor="middle">
        {name.toUpperCase()}
      </text>
    </svg>
  );
}
