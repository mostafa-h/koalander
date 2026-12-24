import Svg, { Circle, Path, Rect } from 'react-native-svg';

import type { DayPlace } from '@/types/settings';

const DOTS = [0, 1, 2, 3, 4].flatMap((column) => [0, 1, 2].map((row) => [10 + column * 8, 52 + row * 8] as const));

/** A tiny phone with its calendar, and where the day appears. */
export function DayPlaceSample({ place, color, accent }: { place: DayPlace; color: string; accent: string }) {
  return (
    <Svg width={52} height={80} viewBox="0 0 52 80">
      {DOTS.map(([x, y]) => <Circle key={`${x}/${y}`} cx={x} cy={y} r={2.6} fill={x === 26 && y === 60 ? accent : color} fillOpacity={x === 26 && y === 60 ? 1 : 0.3} />)}
      {place === 'plain' && <Path d="M9 16H43M9 24H34M9 32H39" stroke={accent} strokeWidth={3} strokeLinecap="round" />}
      {place === 'bubble' && (
        <>
          <Path d="M13 11H39A5 5 0 0 1 44 16V32A5 5 0 0 1 39 37H29L26 43L23 37H13A5 5 0 0 1 8 32V16A5 5 0 0 1 13 11Z" fill={accent} />
          <Path d="M14 20H36M14 28H30" stroke={color} strokeWidth={2.5} strokeLinecap="round" />
        </>
      )}
      {place === 'layer' && (
        <>
          <Path d="M3 38A7 7 0 0 1 10 31H42A7 7 0 0 1 49 38V77H3Z" fill={accent} />
          <Path d="M22 36H30M10 47H40M10 55H32" stroke={color} strokeWidth={2.5} strokeLinecap="round" />
        </>
      )}
      <Rect x={1.5} y={1.5} width={49} height={77} rx={8} fill="none" stroke={color} strokeWidth={2} />
    </Svg>
  );
}
