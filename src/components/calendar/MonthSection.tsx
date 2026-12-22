import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { ReduceMotion, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import type { CalendarEvent, Category, DayKey } from '@/types/event';
import type { WeekStart } from '@/types/settings';
import { monthFromIndex, monthGrid, monthIndexOf, weekFromIndex, weekIndexOf } from '@/utils/calendar';
import { shiftDay } from '@/utils/days';

import { DayGrid } from './DayGrid';
import { Pager } from './Pager';
import { WeekdayRow } from './WeekdayRow';

interface Props {
  isCollapsed: boolean;
  visibleMonth: DayKey;
  selectedDay: DayKey;
  today: DayKey;
  weekStart: WeekStart;
  rowHeight: number;
  events: Map<DayKey, CalendarEvent[]>;
  categories: Category[];
  onSelect: (day: DayKey) => void;
  onShowMonth: (month: DayKey) => void;
  onCreateOn: (day: DayKey) => void;
}

/** Swipeable months that fold down to swipeable weeks. */
export function MonthSection({ isCollapsed, visibleMonth, selectedDay, today, weekStart, rowHeight, events, categories, onSelect, onShowMonth, onCreateOn }: Props) {
  const fullHeight = isCollapsed ? rowHeight : rowHeight * 6;
  const height = useSharedValue(fullHeight);
  useEffect(() => {
    height.set(withTiming(fullHeight, { duration: 240, reduceMotion: ReduceMotion.System }));
  }, [fullHeight, height]);
  const clip = useAnimatedStyle(() => ({ height: height.get(), overflow: 'hidden' }));

  const shared = { selectedDay, today, rowHeight, events, categories, onPressDay: onSelect, onLongPressDay: onCreateOn };
  const week = weekIndexOf(selectedDay, weekStart);

  return (
    <View>
      <WeekdayRow weekStart={weekStart} />
      <Animated.View style={clip}>
        {isCollapsed ? (
          <Pager
            key={`weeks-${weekStart}`}
            index={week}
            height={rowHeight}
            onIndexChange={(next) => onSelect(shiftDay(selectedDay, (next - week) * 7))}
            renderPage={(page) => <DayGrid days={weekFromIndex(page, weekStart)} {...shared} />}
          />
        ) : (
          <Pager
            key="months"
            index={monthIndexOf(visibleMonth)}
            height={rowHeight * 6}
            onIndexChange={(next) => onShowMonth(monthFromIndex(next))}
            renderPage={(page) => {
              const month = monthFromIndex(page);
              return <DayGrid days={monthGrid(month, weekStart)} month={month} {...shared} />;
            }}
          />
        )}
      </Animated.View>
    </View>
  );
}
