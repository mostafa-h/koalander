import { View } from 'react-native';

import type { CalendarEvent, Category, CategoryColor, DayKey } from '@/types/event';
import { isSameMonth } from '@/utils/calendar';

import { DayCell } from './DayCell';

interface Props {
  days: DayKey[];
  /** Days outside this month are faded. Leave out for a single week. */
  month?: DayKey;
  selectedDay: DayKey;
  today: DayKey;
  rowHeight: number;
  events?: Map<DayKey, CalendarEvent[]>;
  categories?: Category[];
  onPressDay: (day: DayKey) => void;
  onLongPressDay?: (day: DayKey) => void;
}

const NO_MARKS: (CategoryColor | null)[] = [];

export function DayGrid({ days, month, selectedDay, today, rowHeight, events, categories = [], onPressDay, onLongPressDay }: Props) {
  const colorOf = new Map(categories.map((c) => [c.id, c.color]));
  const marksFor = (day: DayKey) => events?.get(day)?.map((e) => (e.categoryId ? (colorOf.get(e.categoryId) ?? null) : null)) ?? NO_MARKS;
  // Tab stops once per grid; arrow keys move between days.
  const focusDay = days.includes(selectedDay) ? selectedDay : (days.find((day) => !month || isSameMonth(day, month)) ?? days[0]);

  return (
    <View>
      {Array.from({ length: days.length / 7 }, (_, row) => (
        <View key={row} style={{ flexDirection: 'row' }}>
          {days.slice(row * 7, row * 7 + 7).map((day) => (
            <DayCell
              key={day}
              day={day}
              height={rowHeight}
              isSelected={day === selectedDay}
              isToday={day === today}
              isPast={day < today}
              isOutside={month !== undefined && !isSameMonth(day, month)}
              isFocusable={day === focusDay}
              marks={marksFor(day)}
              onPress={onPressDay}
              onLongPress={onLongPressDay}
            />
          ))}
        </View>
      ))}
    </View>
  );
}
