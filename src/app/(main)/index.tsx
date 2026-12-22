import { format } from 'date-fns';
import { useRouter } from 'expo-router';
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Search } from 'lucide-react-native';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MonthSection } from '@/components/calendar/MonthSection';
import { AppText } from '@/components/common/AppText';
import { Button, IconButton } from '@/components/common/Button';
import { EmptyState, LoadingState } from '@/components/common/States';
import { EventRow } from '@/components/events/EventRow';
import { useCalendarKeys } from '@/features/calendar/useCalendarKeys';
import { useCategories } from '@/features/categories/useCategories';
import { useDayEvents, useEventsByDay } from '@/features/events/useEvents';
import { usePreferences } from '@/features/settings/usePreferences';
import { useCalendarStore } from '@/store/calendarStore';
import { themedStyles, useIsWide } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';
import type { DayKey } from '@/types/event';
import { isSameMonth, monthGrid, shiftMonth } from '@/utils/calendar';
import { fromDayKey, shiftDay } from '@/utils/days';
import { useToday } from '@/utils/useToday';

export default function CalendarScreen() {
  const styles = useStyles();
  const router = useRouter();
  const isWide = useIsWide();
  const insets = useSafeAreaInsets();
  const today = useToday();
  const { hour24, weekStart } = usePreferences();
  const { selectedDay, visibleMonth, isCollapsed, select, showMonth, moveMonth, goToToday, toggleCollapsed } = useCalendarStore();
  const categories = useCategories();
  const collapsed = isCollapsed && !isWide;

  // The neighbouring months are loaded too, so their dots are ready before a swipe ends.
  const from = monthGrid(shiftMonth(visibleMonth, -1), weekStart)[0] ?? visibleMonth;
  const to = monthGrid(shiftMonth(visibleMonth, 1), weekStart)[41] ?? visibleMonth;
  const month = useEventsByDay(from, to);
  const agenda = useDayEvents(selectedDay);

  const create = (day: DayKey = selectedDay) => router.push({ pathname: '/event/new', params: { day } });
  const search = () => router.push('/search');
  const createOn = (day: DayKey) => {
    select(day);
    create(day);
  };
  useCalendarKeys({ moveDay: (days) => select(shiftDay(selectedDay, days)), moveMonth, today: goToToday, create, search });

  const isAway = selectedDay !== today || !isSameMonth(visibleMonth, today);
  const selectedDate = fromDayKey(selectedDay);

  return (
    <View style={[styles.screen, { paddingTop: insets.top }, isWide && styles.wide]}>
      <View style={[styles.calendar, isWide && styles.calendarWide]}>
        <View style={styles.header}>
          <AppText variant="title" accessibilityRole="header" accessibilityLiveRegion="polite" style={styles.month} numberOfLines={1} adjustsFontSizeToFit>
            {format(fromDayKey(visibleMonth), 'MMMM')} <AppText variant="title" color="muted">{format(fromDayKey(visibleMonth), 'yyyy')}</AppText>
          </AppText>
          {isAway && <Button kind="plain" label="Today" onPress={goToToday} />}
          {!collapsed && (
            <>
              <IconButton icon={ChevronLeft} label="Previous month" tone="muted" onPress={() => moveMonth(-1)} />
              <IconButton icon={ChevronRight} label="Next month" tone="muted" onPress={() => moveMonth(1)} />
            </>
          )}
          <IconButton icon={Search} label="Search events" tone="muted" onPress={search} />
        </View>
        <MonthSection
          isCollapsed={collapsed}
          visibleMonth={visibleMonth}
          selectedDay={selectedDay}
          today={today}
          weekStart={weekStart}
          rowHeight={isWide ? 58 : 46}
          events={month.days}
          categories={categories}
          onSelect={select}
          onShowMonth={showMonth}
          onCreateOn={createOn}
        />
        {!isWide && (
          <Pressable accessibilityRole="button" accessibilityLabel={collapsed ? 'Show whole month' : 'Show one week'} aria-expanded={!collapsed} onPress={toggleCollapsed} hitSlop={{ top: 6, bottom: 6 }} style={styles.fold}>
            {collapsed ? <ChevronDown size={18} color={styles.foldIcon.color} strokeWidth={1.6} /> : <ChevronUp size={18} color={styles.foldIcon.color} strokeWidth={1.6} />}
          </Pressable>
        )}
      </View>

      <ScrollView style={styles.agenda} contentContainerStyle={[styles.agendaContent, isWide && styles.agendaWide]}>
        <View style={styles.dayHeading}>
          <AppText variant={isWide ? 'display' : 'title'} accessibilityRole="header">{selectedDay === today ? 'Today' : format(selectedDate, 'EEEE')}</AppText>
          <AppText variant="italic" color="muted">{format(selectedDate, selectedDay === today ? 'EEEE, d MMMM' : 'd MMMM yyyy')}</AppText>
        </View>
        {agenda.failed ? (
          <EmptyState title="This day could not be loaded" message="Close and reopen the app to try again." />
        ) : !agenda.isCurrent ? (
          agenda.data === undefined ? <LoadingState /> : null
        ) : agenda.events.length === 0 ? (
          <EmptyState title="Nothing planned" message={selectedDay < today ? 'This day was left open.' : 'A quiet day, so far.'}>
            <Button kind="outline" label="Add an event" onPress={() => create()} />
          </EmptyState>
        ) : (
          agenda.events.map((event) => (
            <EventRow key={event.id} event={event} day={selectedDay} hour24={hour24} category={categories.find((c) => c.id === event.categoryId)} onPress={() => router.push({ pathname: '/event/[id]', params: { id: event.id } })} />
          ))
        )}
      </ScrollView>
    </View>
  );
}

const useStyles = themedStyles((c) => ({
  screen: { flex: 1 },
  wide: { flexDirection: 'row' },
  calendar: { paddingHorizontal: space.md, borderBottomWidth: 1, borderColor: c.border },
  calendarWide: { width: '46%', maxWidth: 520, padding: space.xl, borderBottomWidth: 0, borderRightWidth: 1 },
  header: { flexDirection: 'row', alignItems: 'center', minHeight: 60, paddingLeft: space.sm },
  month: { flex: 1 },
  fold: { height: 32, alignItems: 'center', justifyContent: 'center' },
  foldIcon: { color: c.muted },
  agenda: { flex: 1 },
  agendaContent: { flexGrow: 1, padding: space.xl, paddingBottom: space.xxxl },
  agendaWide: { padding: space.xxl, paddingTop: space.xxl, maxWidth: 680 },
  dayHeading: { marginBottom: space.md },
}));
