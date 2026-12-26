import { View } from 'react-native';
import type { SharedValue } from 'react-native-reanimated';

import { isNearAccent, numberOn, shadeOf } from '@/features/appearance/dayFill';
import { useCorner } from '@/features/appearance/dayShape';
import { useApp } from '@/features/app/AppProvider';
import type { Measures } from '@/features/calendar/measures';
import { rhythmOf } from '@/features/calendar/pops';
import { useLanguage } from '@/i18n/LanguageProvider';
import { useTheme } from '@/theme/ThemeProvider';
import type { CalendarEvent, Category, CategoryColor, DayKey } from '@/types/event';
import type { DayOccasion } from '@/types/occasion';
import { isSameMonth } from '@/utils/calendar';
import { formatDay, type CalendarSystem } from '@/utils/calendarSystem';

import { DayCell } from './DayCell';

interface Props {
  calendar: CalendarSystem;
  days: DayKey[];
  /** Days outside this month are faded. Leave out for a single week. */
  month?: DayKey;
  selectedDay: DayKey;
  /** Whether it is marked. */
  isChosen?: boolean;
  today: DayKey;
  measures: Measures;
  events?: Map<DayKey, CalendarEvent[]>;
  categories?: Category[];
  occasions?: Map<DayKey, DayOccasion[]>;
  /** Milliseconds since the circles began to pop up. Without it they are simply there. */
  pop?: SharedValue<number>;
  onPressDay: (day: DayKey) => void;
  onLongPressDay?: (day: DayKey) => void;
}

const NO_MARKS: (CategoryColor | null)[] = [];

export function DayGrid({ calendar, days, month, selectedDay, isChosen = true, today, measures, events, categories = [], occasions, pop, onPressDay, onLongPressDay }: Props) {
  const language = useLanguage();
  const corner = useCorner();
  const { colors } = useTheme();
  const { dayFill } = useApp().settings;
  const shadesOf = (day: DayKey, isOutside: boolean) => {
    if (dayFill === 'solid' || isOutside) return {};
    const date = calendar.partsOf(day);
    const count = calendar.daysInMonth(date.year, date.month);
    const now = isSameMonth(day, today, calendar) ? calendar.partsOf(today).day : day < today ? count + 1 : 0;
    const shade = shadeOf(dayFill, colors, date.day, now, count);
    return shade === null ? {} : { shade, onShade: numberOn(shade, colors) };
  };
  const colorOf = new Map(categories.map((c) => [c.id, c.color]));
  const marksFor = (day: DayKey) => events?.get(day)?.map((e) => (e.categoryId ? (colorOf.get(e.categoryId) ?? null) : null)) ?? NO_MARKS;
  // Tab stops once per grid; arrow keys move between days.
  const focusDay = days.includes(selectedDay) ? selectedDay : (days.find((day) => !month || isSameMonth(day, month, calendar)) ?? days[0]);

  return (
    <View>
      {Array.from({ length: days.length / 7 }, (_, row) => (
        <View key={row} style={{ flexDirection: 'row', justifyContent: 'center' }}>
          {days.slice(row * 7, row * 7 + 7).map((day, column) => {
            const isOutside = month !== undefined && !isSameMonth(day, month, calendar);
            const isSelected = isChosen && day === selectedDay;
            const isFilled = dayFill !== 'solid' && !isChosen && !isOutside && day === today;
            return (
              <DayCell
                key={day}
                day={day}
                number={calendar.partsOf(day).day}
                name={formatDay(day, calendar, language, { weekday: 'long' })}
                size={measures.size}
                height={measures.row}
                width={measures.column}
                corner={corner(measures.size)}
                isSelected={isSelected}
                isFilled={isFilled}
                isOutlined={(isSelected || isFilled) && isNearAccent(dayFill)}
                isToday={day === today}
                isPast={day < today}
                {...shadesOf(day, isOutside)}
                isOutside={isOutside}
                isFocusable={day === focusDay}
                marks={marksFor(day)}
                occasions={occasions?.get(day)?.map((o) => o.name).join(language.listSeparator) ?? ''}
                pop={pop}
                turnMs={(row * 7 + column) * rhythmOf(days.length).stagger}
                onPress={onPressDay}
                onLongPress={onLongPressDay}
              />
            );
          })}
        </View>
      ))}
    </View>
  );
}
