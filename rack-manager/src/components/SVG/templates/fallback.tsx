interface Props {
  width: number;
  height: number;
  name: string;
  productName: string;
}

export function FallbackSVG({ width, height, name, productName }: Props) {
  const ventLines = Math.min(10, Math.floor((height - 10) / 4));

  return (
    <svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="xMidYMid meet" role="img" aria-label={name}>
      <title>{name}</title>
      <rect x="0" y="0" width={width} height={height} fill="#2a2a2a" />
      {/* Subtle ventilation pattern */}
      <g transform={`translate(${width - 40}, ${(height - ventLines * 4) / 2})`}>
        {Array.from({ length: ventLines }, (_, i) => (
          <line key={i} x1="0" y1={i * 4} x2="30" y2={i * 4} stroke="#383838" strokeWidth="0.5" />
        ))}
      </g>
      {/* Product name */}
      <text x={width / 2} y={height / 2 - 2} fill="#777" fontSize="9" fontFamily="system-ui" fontWeight="600" textAnchor="middle">
        {productName.toUpperCase()}
      </text>
      <text x={width / 2} y={height / 2 + 10} fill="#555" fontSize="7" fontFamily="system-ui" textAnchor="middle">
        {name}
      </text>
    </svg>
  );
}
