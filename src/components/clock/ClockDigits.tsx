import { Text, View } from 'react-native';

import type { ClockFace } from '@/features/clock/clockFace';

interface FaceProps {
  digits: string;
  font: ClockFace;
  height: number;
  color: string;
  dotColor: string;
}

/** Four staggered digits. The font itself places them: see scripts/make-fonts.py. */
export function ClockDigits({ digits, font, height, color, dotColor }: FaceProps) {
  const face = { position: 'absolute', left: 0, top: 0, width: height * 0.74, height, fontFamily: `clock_${font}`, fontSize: height, lineHeight: height, includeFontPadding: false, writingDirection: 'ltr', textAlign: 'left' } as const;
  return (
    <View style={{ width: height * 0.74, height }}>
      <Text allowFontScaling={false} numberOfLines={1} style={[face, { color: dotColor }]}>:</Text>
      <Text allowFontScaling={false} numberOfLines={1} style={[face, { color }]}>{digits}</Text>
    </View>
  );
}
