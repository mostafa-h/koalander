import { useRouter } from 'expo-router';
import { ChevronDown, ChevronUp, Search } from 'lucide-react-native';
import { Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DateHero } from '@/components/calendar/DateHero';
import { MonthSection } from '@/components/calendar/MonthSection';
import { OccasionList } from '@/components/calendar/OccasionList';
import { AppText } from '@/components/common/AppText';
import { Button, IconButton } from '@/components/common/Button';
import { EmptyState, LoadingState } from '@/components/common/States';
import { useDirectionIcons } from '@/components/common/useDirectionIcons';
import { EventRow } from '@/components/events/EventRow';
import { useCalendarKeys } from '@/features/calendar/useCalendarKeys';
import { useCategories } from '@/features/categories/useCategories';
import { useDayEvents, useEventsByDay } from '@/features/events/useEvents';
import { useOccasionsByDay } from '@/features/occasions/useOccasions';
import { usePreferences } from '@/features/settings/usePreferences';
import { useLanguage } from '@/i18n/LanguageProvider';
import { useCalendarStore } from '@/store/calendarStore';
import { themedStyles, useIsWide } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';
import type { DayKey } from '@/types/event';
import { monthGrid, shiftMonth } from '@/utils/calendar';
import { shiftDay } from '@/utils/days';
import { useToday } from '@/utils/useToday';

export default function CalendarScreen() {
  const styles = useStyles();
  const router = useRouter();
  const { t, digits } = useLanguage();
  const { Back, Forward } = useDirectionIcons();
  const isWide = useIsWide();
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const today = useToday();
  const { hour24, weekStart, calendar } = usePreferences();
  const { selectedDay, isCollapsed, select, showMonth, moveMonth, goToToday, toggleCollapsed } = useCalendarStore();
  const categories = useCategories();
  const collapsed = isCollapsed && !isWide;

  // The neighbouring months are loaded too, so their dots are ready before a swipe ends.
  const from = monthGrid(shiftMonth(selectedDay, -1, calendar), weekStart, calendar)[0] ?? selectedDay;
  const to = monthGrid(shiftMonth(selectedDay, 1, calendar), weekStart, calendar)[41] ?? selectedDay;
  const month = useEventsByDay(from, to);
  const occasions = useOccasionsByDay(from, to);
  const agenda = useDayEvents(selectedDay);

  const create = (day: DayKey = selectedDay) => router.push({ pathname: '/event/new', params: { day } });
  const search = () => router.push('/search');
  const createOn = (day: DayKey) => {
    select(day);
    create(day);
  };
  useCalendarKeys({ moveDay: (days) => select(shiftDay(selectedDay, days)), moveMonth: (months) => moveMonth(months, calendar), today: goToToday, create, search });

  const isShort = height < 780;

  return (
    <View style={[styles.screen, { paddingTop: insets.top }, isWide && styles.wide]}>
      <View style={[styles.calendar, isWide && styles.calendarWide]}>
        <DateHero
          day={selectedDay}
          isToday={selectedDay === today}
          calendar={calendar}
          numeralSize={isWide ? 168 : isShort ? 92 : 116}
          actions={
            <>
              {selectedDay !== today && <Button kind="outline" label={t.today} onPress={goToToday} />}
              <IconButton icon={Back} label={t.previousMonth} onPress={() => moveMonth(-1, calendar)} />
              <IconButton icon={Forward} label={t.nextMonth} onPress={() => moveMonth(1, calendar)} />
              <IconButton icon={Search} label={t.searchEvents} onPress={search} />
            </>
          }
        />
        <View style={{ height: isWide ? space.xxl : isShort ? space.md : space.xl }} />
        <MonthSection
          isCollapsed={collapsed}
          selectedDay={selectedDay}
          today={today}
          weekStart={weekStart}
          calendar={calendar}
          rowHeight={isWide ? 62 : isShort ? 46 : 50}
          events={month.days}
          categories={categories}
          occasions={occasions}
          onSelect={select}
          onShowMonth={(month) => showMonth(month, calendar)}
          onCreateOn={createOn}
        />
        {!isWide && (
          <Pressable accessibilityRole="button" accessibilityLabel={collapsed ? t.showMonth : t.showWeek} aria-expanded={!collapsed} onPress={toggleCollapsed} hitSlop={{ top: 6, bottom: 6 }} style={styles.fold}>
            {collapsed ? <ChevronDown size={18} color={styles.foldIcon.color} strokeWidth={1.6} /> : <ChevronUp size={18} color={styles.foldIcon.color} strokeWidth={1.6} />}
          </Pressable>
        )}
      </View>

      <ScrollView style={styles.agenda} contentContainerStyle={[styles.agendaContent, isWide && styles.agendaWide]}>
        {isWide && agenda.events.length > 0 && (
          <AppText variant="heading" style={styles.count}>{t.events(digits(agenda.events.length), agenda.events.length === 1)}</AppText>
        )}
        <OccasionList occasions={occasions.get(selectedDay) ?? []} />
        {agenda.failed ? (
          <EmptyState title={t.dayFailed} message={t.reopen} />
        ) : !agenda.isCurrent ? (
          agenda.data === undefined ? <LoadingState /> : null
        ) : agenda.events.length === 0 ? (
          <EmptyState title={t.nothingPlanned} message={selectedDay < today ? t.pastDay : t.quietDay}>
            <Button kind="outline" label={t.addEvent} onPress={() => create()} />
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
  calendar: { paddingHorizontal: space.lg, paddingTop: space.sm },
  calendarWide: { width: '50%', maxWidth: 540, padding: space.xxl, borderEndWidth: 1, borderColor: c.border },
  fold: { height: 28, alignItems: 'center', justifyContent: 'center' },
  foldIcon: { color: c.muted },
  agenda: { flex: 1 },
  agendaContent: { flexGrow: 1, paddingHorizontal: space.lg, paddingBottom: space.xxl },
  agendaWide: { padding: space.xxl, paddingTop: space.xxl, maxWidth: 680 },
  count: { paddingBottom: space.sm },
}));
