import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { ReduceMotion, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import type { Measures } from '@/features/calendar/measures';
import type { CalendarEvent, Category, DayKey } from '@/types/event';
import type { DayOccasion } from '@/types/occasion';
import type { WeekStart } from '@/types/settings';
import { monthFromIndex, monthGrid, monthIndexOf, weekFromIndex, weekIndexOf } from '@/utils/calendar';
import type { CalendarSystem } from '@/utils/calendarSystem';
import { shiftDay } from '@/utils/days';

import { Pager } from './Pager';
import { PoppingGrid } from './PoppingGrid';
import { WeekdayRow } from './WeekdayRow';

interface Props {
  isCollapsed: boolean;
  selectedDay: DayKey;
  isChosen: boolean;
  today: DayKey;
  weekStart: WeekStart;
  calendar: CalendarSystem;
  measures: Measures;
  events: Map<DayKey, CalendarEvent[]>;
  categories: Category[];
  occasions: Map<DayKey, DayOccasion[]>;
  onSelect: (day: DayKey) => void;
  onMoveTo: (day: DayKey) => void;
  onShowMonth: (month: DayKey) => void;
  onCreateOn: (day: DayKey) => void;
}

/** Swipeable months that fold down to swipeable weeks. */
export function MonthSection({ isCollapsed, selectedDay, isChosen, today, weekStart, calendar, measures, events, categories, occasions, onSelect, onMoveTo, onShowMonth, onCreateOn }: Props) {
  const rowHeight = measures.row;
  const fullHeight = isCollapsed ? rowHeight : rowHeight * 6;
  const height = useSharedValue(fullHeight);
  useEffect(() => {
    height.set(withTiming(fullHeight, { duration: 240, reduceMotion: ReduceMotion.System }));
  }, [fullHeight, height]);
  const clip = useAnimatedStyle(() => ({ height: height.get(), overflow: 'hidden' }));

  const shared = { calendar, selectedDay, isChosen, today, measures, events, categories, occasions, onPressDay: onSelect, onLongPressDay: onCreateOn };
  const week = weekIndexOf(selectedDay, weekStart);

  return (
    <View>
      <WeekdayRow weekStart={weekStart} column={measures.column} />
      <Animated.View style={clip}>
        {isCollapsed ? (
          <Pager
            key={`weeks-${weekStart}`}
            index={week}
            height={rowHeight}
            onIndexChange={(next) => onMoveTo(shiftDay(selectedDay, (next - week) * 7))}
            renderPage={(page, isShown) => <PoppingGrid isShown={isShown} days={weekFromIndex(page, weekStart)} {...shared} />}
          />
        ) : (
          <Pager
            key={`months-${calendar.id}`}
            index={monthIndexOf(selectedDay, calendar)}
            height={rowHeight * 6}
            onIndexChange={(next) => onShowMonth(monthFromIndex(next, calendar))}
            renderPage={(page, isShown) => {
              const month = monthFromIndex(page, calendar);
              return <PoppingGrid isShown={isShown} days={monthGrid(month, weekStart, calendar)} month={month} {...shared} />;
            }}
          />
        )}
      </Animated.View>
    </View>
  );
}
