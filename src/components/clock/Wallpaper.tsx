import type { ReactNode } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

/** Stands in for a home screen, so that light colors and see-through backgrounds can be judged. */
export function Wallpaper({ children }: { children: ReactNode }) {
  return (
    <View style={{ alignItems: 'center', paddingVertical: 24, borderRadius: 24, overflow: 'hidden' }}>
      <Svg width="100%" height="100%" viewBox="0 0 400 420" preserveAspectRatio="none" style={{ position: 'absolute', top: 0, left: 0 }}>
        <Defs>
          <LinearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#5B6E92" />
            <Stop offset="1" stopColor="#93A5C4" />
          </LinearGradient>
        </Defs>
        <Rect width={400} height={420} fill="url(#sky)" />
        <Circle cx={318} cy={92} r={34} fill="#D9DFEB" fillOpacity={0.5} />
        <Path d="M0 260L90 170L160 235L255 130L400 270V420H0Z" fill="#6C80A6" />
        <Path d="M0 330L120 260L230 330L330 270L400 310V420H0Z" fill="#4A5D80" />
      </Svg>
      {children}
    </View>
  );
}
