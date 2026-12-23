import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';

import { usePreferences } from '@/features/settings/usePreferences';
import type { ClockFace } from '@/features/clock/clockFace';
import { useLanguage } from '@/i18n/LanguageProvider';
import { formatTime } from '@/utils/time';

const MINUTE = 60_000;

function useMinute(): number {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setTimeout(() => setNow(Date.now()), MINUTE - (Date.now() % MINUTE) + 20);
    return () => clearTimeout(timer);
  }, [now]);
  return now;
}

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
export function BigClock(look: Omit<FaceProps, 'digits'>) {
  const language = useLanguage();
  const { hour24 } = usePreferences();
  const time = useMinute();
  const date = new Date(time);
  const hour = hour24 ? date.getHours() : date.getHours() % 12 || 12;
  const digits = [hour, date.getMinutes()].map((n) => String(n).padStart(2, '0')).join('');
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={formatTime(time, hour24, language)}>
      <ClockDigits digits={digits} {...look} />
    </View>
  );
}
