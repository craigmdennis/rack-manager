interface Props {
  width: number;
  height: number;
  name: string;
}

export function ShelfSVG({ width, height, name }: Props) {
  return (
    <svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="xMidYMid meet">
      <rect x="0" y="0" width={width} height={height} fill="#ddd" />
      <line x1="0" y1={height} x2={width} y2={height} stroke="#aaa" strokeWidth="2" />
      <text x={width / 2} y={height / 2 + 3} fill="#999" fontSize="7" fontFamily="system-ui" textAnchor="middle">
        {name.toUpperCase()}
      </text>
    </svg>
  );
}
