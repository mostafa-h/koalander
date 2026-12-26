import { Text, View } from 'react-native';

import { CLOCK_RATIO, type ClockFace } from '@/features/clock/clockFace';
import { useSettings } from '@/features/app/AppProvider';
import { usePreferences } from '@/features/settings/usePreferences';
import { useLanguage } from '@/i18n/LanguageProvider';
import type { DayKey } from '@/types/event';
import type { ClockStyle } from '@/types/settings';
import { isLight } from '@/utils/color';
import { fromDayKey, shiftDay } from '@/utils/days';
import { useToday } from '@/utils/useToday';

import { circledDay } from './DayFaces';
import { Drawing, DrawingView, MUTED } from './Drawing';

interface Props {
  style: Exclude<ClockStyle, 'stacked'>;
  /** Four digits. */
  digits: string;
  font: ClockFace;
  height: number;
  color: string;
  dotColor: string;
}

const QUIET = 0.35;

/**
 * The time in the other styles: texts over each other whose fonts turn a letter and the time into
 * digits, dots and hands. The widget has the same layers: see ClockWidget.kt and scripts/make-fonts.py.
 */
export function TimeFace({ style, digits, font, height, color, dotColor }: Props) {
  const { isRTL } = useLanguage();
  const width = height * CLOCK_RATIO[style];
  const top = isLight(dotColor) ? '#1A1A1A' : '#FFFFFF';
  const hour12 = String(Number(digits.slice(0, 2)) % 12 || 12).padStart(2, '0') + digits.slice(2);
  const mark = (letter: string, ink: string, opacity = 1, time = digits) => <Layer key={letter} font="clock_marks" text={letter + time} color={ink} opacity={opacity} height={height} width={width} />;
  const row = (letter: string, colon: string | null) => [
    colon !== null && <Layer key="colon" font={`clock_${font}`} text={`${letter}xxxx`} color={colon} height={height} width={width} />,
    <Layer key="row" font={`clock_${font}`} text={letter + digits} color={color} height={height} width={width} />,
  ];
  const layers = {
    line: () => row('L', dotColor),
    ring: () => [mark('F', color, QUIET), mark('R', dotColor), ...row('Q', color)],
    orbit: () => [mark('O', color, QUIET), mark('D', dotColor), mark(isRTL ? 'P' : 'N', top), ...row('U', null)],
    hands: () => [mark('C', color, QUIET), mark('H', color, 1, hour12), mark('M', dotColor)],
    week: () => row('W', dotColor),
  };
  const words = useWords(style);
  return (
    <View style={{ width, height }}>
      <View style={{ position: 'absolute' }}>
        <DrawingView drawing={words} width={width} colors={{ ink: color, accent: dotColor, top, behind: isLight(color) ? '#33415C' : '#FFFFFF' }} />
      </View>
      {layers[style]()}
    </View>
  );
}

function Layer({ font, text, color, opacity = 1, height, width }: { font: string; text: string; color: string; opacity?: number; height: number; width: number }) {
  return <Text allowFontScaling={false} numberOfLines={1} style={{ position: 'absolute', left: 0, top: 0, width, height, fontFamily: font, fontSize: height, lineHeight: height, includeFontPadding: false, writingDirection: 'ltr', textAlign: 'left', color, opacity }}>{text}</Text>;
}

/** The date, placed around the digits. */
function useWords(style: Props['style']): Drawing {
  const today = useToday();
  const { calendar, weekStart } = usePreferences(useSettings().clockCalendar);
  const { digits, isRTL, months, weekdays, narrowWeekdays } = useLanguage();
  const [strong, plain] = isRTL ? ['Vazirmatn_600SemiBold', 'Vazirmatn_400Regular'] : ['Inter_600SemiBold', 'Inter_400Regular'];
  const dayOf = (day: DayKey) => digits(calendar.partsOf(day).day);
  const of = fromDayKey(today).getDay();
  const weekday = weekdays[of] ?? '';
  const date = `${dayOf(today)} ${months[calendar.id][calendar.partsOf(today).month - 1]}`;
  const d = new Drawing(1000 * CLOCK_RATIO[style], 1000);
  const lines = (first: number, second: number, size: number, room: number) => {
    d.text(weekday, 500, first, size, strong, { align: 'center', room, fits: true });
    d.text(date, 500, second, size, plain, { align: 'center', room, fits: true });
  };
  if (style === 'ring') lines(625, 715, 74, 620);
  else if (style === 'orbit') lines(650, 722, 62, 440);
  else if (style === 'hands') lines(690, 762, 58, 480);
  else if (style === 'line') d.text(`${weekday} ${date}`, 1100, 850, 160, plain, { align: 'center', room: 1900, fits: true });
  else {
    const passed = (of - weekStart + 7) % 7;
    for (let i = 0; i < 7; i++) {
      const x = 140 + i * 270;
      d.text(narrowWeekdays[(weekStart + i) % 7] ?? '', x, 620, 78, plain, { opacity: MUTED, align: 'center', room: 200 });
      circledDay(d, x, 820, 112, 104, i - passed, dayOf(shiftDay(today, i - passed)), strong, strong);
    }
  }
  return d;
}
