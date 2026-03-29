interface Props {
  width: number;
  height: number;
  name: string;
}

export function ShelfSVG({ width, height, name }: Props) {
  const shelfThickness = 4;

  return (
    <svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="xMidYMid meet" role="img" aria-label={name}>
      <title>{name}</title>
      {/* Shelf surface — thick bottom bar */}
      <rect x="0" y={height - shelfThickness} width={width} height={shelfThickness} fill="#555" />
      {/* Label */}
      <text x={width / 2} y={(height - shelfThickness) / 2 + 3} fill="#666" fontSize="7" fontFamily="system-ui" textAnchor="middle">
        {name.toUpperCase()}
      </text>
    </svg>
  );
}
