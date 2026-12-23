import { Text, View } from 'react-native';

import { usePreferences } from '@/features/settings/usePreferences';
import type { ClockFace } from '@/features/clock/clockFace';
import { useLanguage } from '@/i18n/LanguageProvider';
import type { ClockStyle } from '@/types/settings';
import { formatTime } from '@/utils/time';
import { useMinute } from '@/utils/useMinute';

import { TimeFace } from './TimeFace';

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

/** The time now. */
export function BigClock({ style, ...look }: Omit<FaceProps, 'digits'> & { style: ClockStyle }) {
  const language = useLanguage();
  const { hour24 } = usePreferences();
  const time = useMinute();
  const date = new Date(time);
  const hour = hour24 ? date.getHours() : date.getHours() % 12 || 12;
  const digits = [hour, date.getMinutes()].map((n) => String(n).padStart(2, '0')).join('');
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={formatTime(time, hour24, language)}>
      {style === 'stacked' ? <ClockDigits digits={digits} {...look} /> : <TimeFace style={style} digits={digits} {...look} />}
    </View>
  );
}
