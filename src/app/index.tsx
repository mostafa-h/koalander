import { useRouter } from 'expo-router';
import { ChevronDown, ChevronUp } from 'lucide-react-native';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DateHero } from '@/components/calendar/DateHero';
import { DayPanel } from '@/components/calendar/DayPanel';
import { MonthSection } from '@/components/calendar/MonthSection';
import { TopBar } from '@/components/calendar/TopBar';
import { DayEvents } from '@/components/events/DayEvents';
import { useApp } from '@/features/app/AppProvider';
import { useCalendarKeys } from '@/features/calendar/useCalendarKeys';
import { measureMonth } from '@/features/calendar/measures';
import { useCalendarSpace, WIDEST_SIDE } from '@/features/calendar/useCalendarSpace';
import { useCategories } from '@/features/categories/useCategories';
import { useEventsByDay } from '@/features/events/useEvents';
import { useOccasionsByDay } from '@/features/occasions/useOccasions';
import { usePreferences } from '@/features/settings/usePreferences';
import { useLanguage } from '@/i18n/LanguageProvider';
import { useCalendarStore } from '@/store/calendarStore';
import { themedStyles } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';
import type { DayKey } from '@/types/event';
import { monthGrid, shiftMonth } from '@/utils/calendar';
import { fromDayKey, shiftDay } from '@/utils/days';
import { useToday } from '@/utils/useToday';

export default function CalendarScreen() {
  const styles = useStyles();
  const router = useRouter();
  const { t, isRTL } = useLanguage();
  const { isWide, isShort, isTiny, width, row } = useCalendarSpace();
  const insets = useSafeAreaInsets();
  const today = useToday();
  const { weekStart, calendar } = usePreferences();
  const { selectedDay, isChosen, isCollapsed, select, toggle, release, moveTo, showMonth, moveMonth, goToToday, toggleCollapsed } = useCalendarStore();
  const categories = useCategories();
  const { dayPlace, alwaysShowDay, dayGap } = useApp().settings;
  const measures = measureMonth(width, row, dayGap);
  const collapsed = isCollapsed && !isWide;

  // The neighbouring months are loaded too, so their dots are ready before a swipe ends.
  const from = monthGrid(shiftMonth(selectedDay, -1, calendar), weekStart, calendar)[0] ?? selectedDay;
  const to = monthGrid(shiftMonth(selectedDay, 1, calendar), weekStart, calendar)[41] ?? selectedDay;
  const month = useEventsByDay(from, to);
  const occasions = useOccasionsByDay(from, to);

  const create = (day: DayKey = selectedDay) => router.push({ pathname: '/event/new', params: { day } });
  const search = () => router.push('/search');
  const createOn = (day: DayKey) => {
    select(day);
    create(day);
  };
  useCalendarKeys({ moveDay: (days) => select(shiftDay(selectedDay, days)), moveMonth: (months) => moveMonth(months, calendar), today: goToToday, create, search });

  const topBar = <TopBar showsToday={selectedDay !== today} onToday={goToToday} onMove={(months) => moveMonth(months, calendar)} onSearch={search} onCreate={() => create()} onSettings={() => router.push('/settings')} />;
  // A layer would hide the calendar for good.
  const isAlways = alwaysShowDay && (dayPlace !== 'layer' || isWide);
  // Folding makes room for what is in the day, so an empty space has no need for it. A folded month can always be opened again.
  const isFull = (month.days.get(selectedDay)?.length ?? 0) + (occasions.get(selectedDay)?.length ?? 0) > 0;
  const canFold = collapsed || (dayPlace !== 'layer' && (isAlways || isChosen) && isFull);
  // From the middle of the calendar, as a part of its width.
  const aside = (((fromDayKey(selectedDay).getDay() - weekStart + 7.5) % 7) - 3.5) * ((measures.column ?? width / 7) / width);
  const dayPanel = (
    <DayPanel day={isAlways || isChosen ? selectedDay : null} place={dayPlace} isWide={isWide} from={0.5 + (isRTL ? -aside : aside)} onClose={isAlways ? undefined : release}>
      {(day) => <DayEvents day={day} isWide={isWide} hasRoom={isWide || !isShort || dayPlace === 'layer'} onCreate={create} />}
    </DayPanel>
  );
  const calendarSection = (
    <>
      <DateHero day={selectedDay} isToday={selectedDay === today} calendar={calendar} numeralSize={isWide ? 168 : isTiny ? 72 : isShort ? 92 : 116} />
      <View style={{ height: isWide ? space.xxl : isTiny ? 0 : isShort ? space.md : space.xl }} />
      <MonthSection
        isCollapsed={collapsed}
        selectedDay={selectedDay}
        isChosen={isAlways || isChosen}
        today={today}
        weekStart={weekStart}
        calendar={calendar}
        measures={measures}
        events={month.days}
        categories={categories}
        occasions={occasions}
        onSelect={toggle}
        onMoveTo={moveTo}
        onShowMonth={(month) => showMonth(month, calendar)}
        onCreateOn={createOn}
      />
    </>
  );

  if (isWide) {
    return (
      <View style={[styles.screen, styles.wide, { paddingTop: insets.top }]}>
        <View style={styles.calendarWide}>
          {topBar}
          <View style={styles.screen} />
          {calendarSection}
        </View>
        <View style={styles.screen}>{dayPanel}</View>
      </View>
    );
  }
  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <View style={styles.side}>{topBar}</View>
      <View style={styles.screen}>{dayPlace !== 'layer' && dayPanel}</View>
      {/* Within reach of the thumb: the calendar along the bottom edge, and the chosen date on top of it. */}
      <View style={[styles.side, { paddingBottom: Math.max(insets.bottom, space.sm) }]}>
        <View style={styles.foldRoom}>
          {canFold && (
            <Pressable accessibilityRole="button" accessibilityLabel={collapsed ? t.showMonth : t.showWeek} aria-expanded={!collapsed} onPress={toggleCollapsed} hitSlop={{ top: 6, bottom: 6 }} style={styles.fold}>
              {collapsed ? <ChevronUp size={18} color={styles.foldIcon.color} strokeWidth={1.6} /> : <ChevronDown size={18} color={styles.foldIcon.color} strokeWidth={1.6} />}
            </Pressable>
          )}
        </View>
        {calendarSection}
      </View>
      {dayPlace === 'layer' && dayPanel}
    </View>
  );
}

const useStyles = themedStyles((c) => ({
  screen: { flex: 1 },
  wide: { flexDirection: 'row' },
  side: { paddingHorizontal: space.lg },
  calendarWide: { width: '50%', maxWidth: WIDEST_SIDE, padding: space.xxl, paddingTop: space.md, borderEndWidth: 1, borderColor: c.border },
  foldRoom: { height: 28 },
  fold: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  foldIcon: { color: c.muted },
}));
