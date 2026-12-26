import { Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { useSettings } from '@/features/app/AppProvider';
import { dayFace, dayFontFamily } from '@/features/clock/clockFace';
import type { WidgetPlan } from '@/features/clock/widgetPlans';
import { usePreferences } from '@/features/settings/usePreferences';
import { useLanguage } from '@/i18n/LanguageProvider';
import type { DayKey } from '@/types/event';
import type { DayFont } from '@/types/settings';
import { fromDayKey, shiftDay } from '@/utils/days';

import { wordWidth } from './wordWidth';

// The measures match modules/home-widgets/.../DayDial.kt.
const WIDTH = 522;
const HEIGHT = 700;
const CENTER = -145;
const RADIUS = 301;
const STEP = 25;
const NAMES = 316;
const NAME_SIZE = 30;
const LOWEST = 330;
const FULL = 0.92;
const MUTED = 0.65;
const FAINT = 0.19;
/** Over a wallpaper or a chosen color, the other days need more strength. */
const FAINT_CHOSEN = 0.43;
/** From the baseline to the middle of a digit, for its size. */
const MIDDLE = 0.36;

interface Props {
  day: DayKey;
  width: number;
  height: number;
  font: DayFont | null;
  size: number;
  ink: string;
  isInkChosen: boolean;
  /** Null follows the text, more quietly. */
  ring: string | null;
  plans: readonly WidgetPlan[];
}

/** A day beside a large circle that carries the days around it, entering from the edge where reading starts. */
export function DayDial({ day, width, height, font, size, ink, isInkChosen, ring, plans }: Props) {
  const { calendar } = usePreferences(useSettings().dayCalendar);
  const { digits, isRTL, months, weekdays, t } = useLanguage();
  const numerals = dayFontFamily(dayFace(font, isRTL));
  const [strong, plain] = isRTL ? ['Vazirmatn_600SemiBold', 'Vazirmatn_400Regular'] : ['Inter_600SemiBold', 'Inter_400Regular'];
  const scale = Math.min(width / WIDTH, height / HEIGHT);
  const more = Math.max(0, size - 1);
  const start = NAMES + 130 * more;
  const turn = isRTL ? -1 : 1;
  const across = (x: number) => (isRTL ? width - x * scale : x * scale);
  const down = (y: number) => height / 2 + y * scale;
  const color = ring ?? ink;
  const quiet = ring ? 1 : FAINT;

  const around = [-2, -1, 0, 1, 2].map((offset) => {
    const angle = (offset * STEP * Math.PI) / 180;
    const reach = offset === 0 ? 384 + 65 * more : 368 + 45 * more;
    const at = (radius: number) => ({ x: CENTER + radius * Math.cos(angle), y: radius * Math.sin(angle) });
    return { offset, mark: at(RADIUS), number: at(reach), text: digits(String(calendar.partsOf(shiftDay(day, offset)).day).padStart(2, '0')) };
  });
  const names = [
    { text: months[calendar.id][calendar.partsOf(day).month - 1] ?? '', font: strong, baseline: -6, opacity: FULL },
    { text: weekdays[fromDayKey(day).getDay()] ?? '', font: plain, baseline: 28, opacity: MUTED },
  ];
  // Long names make both of them smaller.
  const fit = Math.min(1, ...names.map((name) => (WIDTH - start - 12) / wordWidth(name.text, NAME_SIZE * size, name.font)));
  const nameSize = NAME_SIZE * size * fit;

  const planSize = Math.min(34, Math.max(28, 11.5 / scale));
  const room = width / scale - start - 12;
  const lines: { plan: WidgetPlan; top: number }[] = [];
  let next = 58 * size;
  for (const plan of plans) {
    const tall = planSize * (plan.time === '' ? 1.45 : 2.4);
    // The numbers after today come closer further down.
    if (next + tall > LOWEST) break;
    lines.push({ plan, top: next });
    next += tall;
  }

  /** A line of text that begins at `x` and stands on `baseline`. */
  const line = (key: string, text: string, x: number, baseline: number, letters: number, family: string, opacity: number, most: number) => (
    <Text key={key} allowFontScaling={false} numberOfLines={1} style={{ position: 'absolute', [isRTL ? 'right' : 'left']: x * scale, top: down(baseline - letters * MIDDLE) - letters * scale * 0.75, width: most * scale, fontFamily: family, fontSize: letters * scale, lineHeight: letters * scale * 1.5, textAlign: isRTL ? 'right' : 'left', writingDirection: isRTL ? 'rtl' : 'ltr', color: ink, opacity }}>{text}</Text>
  );

  return (
    <View style={{ position: 'absolute', top: 0, left: 0, width, height }}>
      <Svg width={width} height={height} style={{ position: 'absolute', top: 0, left: 0 }}>
        <Circle cx={across(CENTER)} cy={down(0)} r={RADIUS * scale} fill="none" stroke={color} strokeWidth={(ring ? 3 : 2) * scale} strokeOpacity={quiet} />
        {around.map(({ offset, mark }) => <Circle key={offset} cx={across(mark.x)} cy={down(mark.y)} r={(offset === 0 ? 7 : 5) * scale} fill={color} fillOpacity={offset === 0 ? FULL : quiet} />)}
        {lines.map(({ plan, top }) => plan.isOccasion && <Circle key={top} cx={across(start + 9)} cy={down(top + planSize * 0.56)} r={planSize * 0.27 * scale} fill="none" stroke={color} strokeWidth={4 * scale} strokeOpacity={FULL} />)}
      </Svg>
      {around.map(({ offset, number, text }) => {
        const letters = (offset === 0 ? 86 : 62) * size * scale;
        return (
          <Text key={offset} allowFontScaling={false} numberOfLines={1} style={{ position: 'absolute', left: across(number.x) - letters * 1.5, top: down(number.y) - letters * 0.75, width: letters * 3, fontFamily: numerals, fontSize: letters, lineHeight: letters * 1.5, textAlign: 'center', color: ink, opacity: offset === 0 ? FULL : isInkChosen ? FAINT_CHOSEN : FAINT, transform: [{ rotate: `${turn * offset * STEP}deg` }] }}>{text}</Text>
        );
      })}
      {names.map((name) => line(name.text, name.text, start, name.baseline * size * fit, nameSize, name.font, name.opacity, WIDTH - start))}
      {lines.map(({ plan, top }, i) => {
        if (i === lines.length - 1 && plans.length > lines.length) return line(`more${top}`, t.more.replace('#', digits(plans.length - lines.length + 1)), start, top + planSize * 0.92, planSize, plain, MUTED, room);
        const inset = plan.isOccasion ? planSize : 0;
        return [
          line(`title${top}`, plan.title, start + inset, top + planSize * 0.92, planSize, strong, FULL, room - inset),
          plan.time !== '' && line(`time${top}`, plan.time, start, top + planSize * 1.92, planSize * 0.83, plain, MUTED, room),
        ];
      })}
    </View>
  );
}
