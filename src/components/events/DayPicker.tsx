import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';

import type { DayKey } from '@/types/event';
import type { WeekStart } from '@/types/settings';
import { monthGrid, shiftMonth } from '@/utils/calendar';
import { formatMonth, type CalendarSystem } from '@/utils/calendarSystem';
import { useToday } from '@/utils/useToday';

import { DayGrid } from '../calendar/DayGrid';
import { WeekdayRow } from '../calendar/WeekdayRow';
import { AppText } from '../common/AppText';
import { IconButton } from '../common/Button';

interface Props {
  value: DayKey;
  weekStart: WeekStart;
  calendar: CalendarSystem;
  onChange: (day: DayKey) => void;
}

/** A small month for choosing one day. */
export function DayPicker({ value, weekStart, calendar, onChange }: Props) {
  const today = useToday();
  const [month, setMonth] = useState(value);
  return (
    <View>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <IconButton icon={ChevronLeft} label="Earlier month" tone="muted" onPress={() => setMonth(shiftMonth(month, -1, calendar))} />
        <AppText variant="label" style={{ flex: 1, textAlign: 'center' }} accessibilityLiveRegion="polite">{formatMonth(month, calendar)}</AppText>
        <IconButton icon={ChevronRight} label="Later month" tone="muted" onPress={() => setMonth(shiftMonth(month, 1, calendar))} />
      </View>
      <WeekdayRow weekStart={weekStart} />
      <DayGrid calendar={calendar} days={monthGrid(month, weekStart, calendar)} month={month} selectedDay={value} today={today} rowHeight={40} onPressDay={onChange} />
    </View>
  );
}
