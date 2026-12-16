import { PORT_W, PORT_H, PORT_GAP_X, RJ45Port, DARK_CHASSIS, DARK_EDGE } from './shared';

interface Props {
  width: number;
  height: number;
  name: string;
}

export function PatchPanelSVG({ width, height, name }: Props) {
  const groupCount = 4;
  const portsPerGroup = 6;
  // Group dimensions
  const groupW = portsPerGroup * (PORT_W + PORT_GAP_X) - PORT_GAP_X;
  const groupGap = 10;
  const totalGroupsW = groupCount * groupW + (groupCount - 1) * groupGap;
  const startX = (width - totalGroupsW) / 2;

  // Vertical positioning
  const labelH = 5;
  const labelGap = 1.5;
  const portY = (height - PORT_H) / 2 + 2;
  const labelY = portY - labelGap - labelH;
  const numberY = portY + PORT_H + 5;

  return (
    <svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" role="img" aria-label={name}>
      <title>{name}</title>

      {/* Dark chassis */}
      <rect x={0} y={0} width={width} height={height} rx={2} fill={DARK_CHASSIS} />

      {/* Subtle top/bottom edge highlight */}
      <rect x={0} y={0} width={width} height={1} fill={DARK_EDGE} />

      {/* Port groups */}
      {Array.from({ length: groupCount }, (_, gi) => {
        const groupX = startX + gi * (groupW + groupGap);
        return (
          <g key={gi}>
            {/* White label strip above group */}
            <rect
              x={groupX - 1}
              y={labelY}
              width={groupW + 2}
              height={labelH}
              rx={0.5}
              fill="#e4e6ea"
            />

            {/* Ports */}
            {Array.from({ length: portsPerGroup }, (_, pi) => {
              const portIndex = gi * portsPerGroup + pi;
              const px = groupX + pi * (PORT_W + PORT_GAP_X);
              return (
                <g key={portIndex}>
                  <RJ45Port x={px} y={portY} variant="dark" />
                  <text
                    x={px + PORT_W / 2}
                    y={numberY}
                    fill="#65686f"
                    fontSize={3}
                    fontFamily="system-ui"
                    textAnchor="middle"
                  >
                    {portIndex + 1}
                  </text>
                </g>
              );
            })}
          </g>
        );
      })}

      {/* Cat.6 label on right side */}
      <text
        x={width - 12}
        y={height / 2 + 2}
        fill="#54575d"
        fontSize={4}
        fontFamily="system-ui"
        textAnchor="middle"
      >
        Cat.6
      </text>
    </svg>
  );
}
