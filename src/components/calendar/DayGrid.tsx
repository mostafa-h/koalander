import { View } from 'react-native';
import type { SharedValue } from 'react-native-reanimated';

import { useCorner } from '@/features/appearance/dayShape';
import { rhythmOf } from '@/features/calendar/pops';
import { useLanguage } from '@/i18n/LanguageProvider';
import type { CalendarEvent, Category, CategoryColor, DayKey } from '@/types/event';
import type { DayOccasion } from '@/types/occasion';
import { isSameMonth } from '@/utils/calendar';
import { formatDay, type CalendarSystem } from '@/utils/calendarSystem';

import { DayCell, MARK_SPACE } from './DayCell';

interface Props {
  calendar: CalendarSystem;
  days: DayKey[];
  /** Days outside this month are faded. Leave out for a single week. */
  month?: DayKey;
  selectedDay: DayKey;
  /** Whether it is marked. */
  isChosen?: boolean;
  today: DayKey;
  rowHeight: number;
  events?: Map<DayKey, CalendarEvent[]>;
  categories?: Category[];
  occasions?: Map<DayKey, DayOccasion[]>;
  /** Milliseconds since the circles began to pop up. Without it they are simply there. */
  pop?: SharedValue<number>;
  onPressDay: (day: DayKey) => void;
  onLongPressDay?: (day: DayKey) => void;
}

const NO_MARKS: (CategoryColor | null)[] = [];

export function DayGrid({ calendar, days, month, selectedDay, isChosen = true, today, rowHeight, events, categories = [], occasions, pop, onPressDay, onLongPressDay }: Props) {
  const language = useLanguage();
  const corner = useCorner();
  const colorOf = new Map(categories.map((c) => [c.id, c.color]));
  const marksFor = (day: DayKey) => events?.get(day)?.map((e) => (e.categoryId ? (colorOf.get(e.categoryId) ?? null) : null)) ?? NO_MARKS;
  // Tab stops once per grid; arrow keys move between days.
  const focusDay = days.includes(selectedDay) ? selectedDay : (days.find((day) => !month || isSameMonth(day, month, calendar)) ?? days[0]);

  return (
    <View>
      {Array.from({ length: days.length / 7 }, (_, row) => (
        <View key={row} style={{ flexDirection: 'row' }}>
          {days.slice(row * 7, row * 7 + 7).map((day, column) => (
            <DayCell
              key={day}
              day={day}
              number={calendar.partsOf(day).day}
              name={formatDay(day, calendar, language, { weekday: 'long' })}
              height={rowHeight}
              corner={corner(rowHeight - MARK_SPACE)}
              isSelected={isChosen && day === selectedDay}
              isToday={day === today}
              isPast={day < today}
              isOutside={month !== undefined && !isSameMonth(day, month, calendar)}
              isFocusable={day === focusDay}
              marks={marksFor(day)}
              occasions={occasions?.get(day)?.map((o) => o.name).join(language.listSeparator) ?? ''}
              pop={pop}
              turnMs={(row * 7 + column) * rhythmOf(days.length).stagger}
              onPress={onPressDay}
              onLongPress={onLongPressDay}
            />
          ))}
        </View>
      ))}
    </View>
  );
}
