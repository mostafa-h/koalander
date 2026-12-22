import { Text, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { useApp } from '@/features/app/AppProvider';
import { dayInk } from '@/features/clock/dayInk';
import { usePreferences } from '@/features/settings/usePreferences';
import { useLanguage } from '@/i18n/LanguageProvider';
import { useTheme } from '@/theme/ThemeProvider';
import { formatDay } from '@/utils/calendarSystem';
import { fromDayKey, shiftDay } from '@/utils/days';
import { useToday } from '@/utils/useToday';

// The measures match modules/home-widgets/.../DayDial.kt.
const WIDTH = 522;
const HEIGHT = 700;
const CENTER = -145;
const RADIUS = 301;
const STEP = 25;
const NAMES = 316;
const fill = { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 } as const;
const OFFSETS = [-2, -1, 0, 1, 2];

/** Today beside a large circle that carries the days around it. */
export function DayDial({ width }: { width: number }) {
  const { isDark } = useTheme();
  const { daySurface: surface, dayBackground, dayText, dayRing } = useApp().settings;
  const language = useLanguage();
  const { calendar } = usePreferences();
  const today = useToday();
  const scale = width / WIDTH;
  const height = HEIGHT * scale;
  const chosenInk = dayInk(surface, dayBackground, dayText);
  const ink = chosenInk ?? (isDark ? '#F0EEEA' : '#2B2B2B');
  const faint = chosenInk ? 0.43 : 0.19;
  const ring = dayRing ?? ink;
  const ringStrength = dayRing ? 1 : 0.19;
  const card = dayBackground ?? (surface === 'glass' ? '#FFFFFF' : isDark ? '#1F1F1E' : '#F0F0F0');
  const side = language.isRTL ? 'right' : 'left';
  const turn = language.isRTL ? -1 : 1;
  const at = (x: number) => (language.isRTL ? WIDTH - x : x);
  const points = OFFSETS.map((offset) => {
    const angle = (offset * STEP * Math.PI) / 180;
    const reach = offset === 0 ? 384 : 368;
    return { offset, dot: [CENTER + RADIUS * Math.cos(angle), HEIGHT / 2 + RADIUS * Math.sin(angle)] as const, label: [CENTER + reach * Math.cos(angle), HEIGHT / 2 + reach * Math.sin(angle)] as const };
  });
  const names = { fontSize: 30 * scale, lineHeight: 38 * scale, color: ink, textAlign: side, writingDirection: language.isRTL ? 'rtl' : 'ltr' } as const;
  const { month } = calendar.partsOf(today);
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={formatDay(today, calendar, language, { weekday: 'long' })} style={{ width, height, borderRadius: 24, overflow: 'hidden' }}>
      {surface !== 'clear' && <View style={[fill, { backgroundColor: card, opacity: surface === 'glass' ? 0.3 : 1 }]} />}
      {surface === 'glass' && (
        <Svg width={width} height={height} style={fill}>
          <Defs>
            <LinearGradient id="shine" x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0.4} />
              <Stop offset="0.5" stopColor="#FFFFFF" stopOpacity={0.08} />
              <Stop offset="1" stopColor="#FFFFFF" stopOpacity={0.18} />
            </LinearGradient>
          </Defs>
          <Rect x={0.5} y={0.5} width={width - 1} height={height - 1} rx={23.5} fill="url(#shine)" stroke="#FFFFFF" strokeOpacity={0.5} />
        </Svg>
      )}
      <Svg width={width} height={height} style={fill} viewBox={`0 0 ${WIDTH} ${HEIGHT}`}>
        <Circle cx={at(CENTER)} cy={HEIGHT / 2} r={RADIUS} stroke={ring} strokeOpacity={ringStrength} strokeWidth={dayRing ? 3 : 2} fill="none" />
        {points.map(({ offset, dot: [x, y] }) => <Circle key={offset} cx={at(x)} cy={y} r={offset === 0 ? 7 : 5} fill={ring} fillOpacity={offset === 0 ? 0.92 : ringStrength} />)}
      </Svg>
      {points.map(({ offset, label: [x, y] }) => {
        const size = (offset === 0 ? 86 : 62) * scale;
        return (
          <Text
            key={offset}
            allowFontScaling={false}
            style={{ position: 'absolute', left: at(x) * scale - size, top: y * scale - size * 0.6, width: size * 2, fontSize: size, lineHeight: size * 1.2, textAlign: 'center', color: ink, opacity: offset === 0 ? 0.92 : faint, fontFamily: language.isRTL ? 'Vazirmatn_700Bold' : 'dial_latin', includeFontPadding: false, transform: [{ rotate: `${turn * offset * STEP}deg` }] }}
          >
            {language.digits(String(calendar.partsOf(shiftDay(today, offset)).day).padStart(2, '0'))}
          </Text>
        );
      })}
      <View style={{ position: 'absolute', [side]: NAMES * scale, top: 0, bottom: 0, width: (WIDTH - NAMES - 12) * scale, justifyContent: 'center' }}>
        <Text allowFontScaling={false} numberOfLines={1} adjustsFontSizeToFit style={[names, { opacity: 0.92, fontFamily: language.isRTL ? 'Vazirmatn_600SemiBold' : 'Inter_600SemiBold' }]}>{language.months[calendar.id][month - 1]}</Text>
        <Text allowFontScaling={false} numberOfLines={1} adjustsFontSizeToFit style={[names, { opacity: 0.65, fontFamily: language.isRTL ? 'Vazirmatn_400Regular' : 'Inter_400Regular' }]}>{language.weekdays[fromDayKey(today).getDay()]}</Text>
      </View>
    </View>
  );
}
