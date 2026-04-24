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
      <text x={width / 2} y={(height - shelfThickness) / 2 + 3} fill="#888" fontSize="8" fontFamily="system-ui" textAnchor="middle">
        {name.toUpperCase()}
      </text>
      <rect x="0" y={height - shelfThickness} width={width} height={shelfThickness} fill="#555" />
    </svg>
  );
}
