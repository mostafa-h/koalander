import { Image, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import type { Surface } from '@/types/settings';

import grain from '../../../assets/grain.png';

export const CORNER = 24;
const fill = { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 } as const;

/** What lies behind a widget. The strengths match modules/home-widgets/.../Backdrop.kt. */
export function Backdrop({ surface, color, width, height }: { surface: Surface; color: string; width: number; height: number }) {
  if (surface === 'clear') return null;
  const isLit = surface !== 'solid';
  return (
    <View pointerEvents="none" style={[fill, { borderRadius: CORNER, overflow: 'hidden' }]}>
      <View style={[fill, { backgroundColor: color, opacity: surface === 'glass' ? 0.3 : surface === 'frost' ? 0.55 : 1 }]} />
      {surface === 'frost' && <Image source={grain} resizeMode="repeat" style={[fill, { width, height }]} accessible={false} />}
      {isLit && (
        <Svg width={width} height={height} style={fill}>
          <Defs>
            <LinearGradient id="shine" x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0.4} />
              <Stop offset="0.5" stopColor="#FFFFFF" stopOpacity={0.08} />
              <Stop offset="1" stopColor="#FFFFFF" stopOpacity={0.18} />
            </LinearGradient>
          </Defs>
          <Rect x={0.5} y={0.5} width={width - 1} height={height - 1} rx={CORNER - 0.5} fill="url(#shine)" stroke="#FFFFFF" strokeOpacity={0.5} />
        </Svg>
      )}
    </View>
  );
}
