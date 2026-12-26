import { useState } from 'react';
import { View } from 'react-native';

import { useLanguage } from '@/i18n/LanguageProvider';
import type { DayKey } from '@/types/event';
import type { WeekStart } from '@/types/settings';
import { monthGrid, shiftMonth } from '@/utils/calendar';
import { formatMonth, type CalendarSystem } from '@/utils/calendarSystem';
import { useToday } from '@/utils/useToday';

import { DayGrid } from '../calendar/DayGrid';
import { WeekdayRow } from '../calendar/WeekdayRow';
import { AppText } from '../common/AppText';
import { useDirectionIcons } from '../common/useDirectionIcons';
import { IconButton } from '../common/Button';

interface Props {
  value: DayKey;
  weekStart: WeekStart;
  calendar: CalendarSystem;
  onChange: (day: DayKey) => void;
}

const MEASURES = { size: 30, row: 40 };

/** A small month for choosing one day. */
export function DayPicker({ value, weekStart, calendar, onChange }: Props) {
  const today = useToday();
  const language = useLanguage();
  const { Back, Forward } = useDirectionIcons();
  const [month, setMonth] = useState(value);
  return (
    <View>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <IconButton icon={Back} label={language.t.earlierMonth} tone="muted" onPress={() => setMonth(shiftMonth(month, -1, calendar))} />
        <AppText variant="label" style={{ flex: 1, textAlign: 'center' }} accessibilityLiveRegion="polite">{formatMonth(month, calendar, language)}</AppText>
        <IconButton icon={Forward} label={language.t.laterMonth} tone="muted" onPress={() => setMonth(shiftMonth(month, 1, calendar))} />
      </View>
      <WeekdayRow weekStart={weekStart} />
      <DayGrid calendar={calendar} days={monthGrid(month, weekStart, calendar)} month={month} selectedDay={value} today={today} measures={MEASURES} onPressDay={onChange} />
    </View>
  );
}
