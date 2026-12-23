import { useRouter } from 'expo-router';
import { ChevronDown, ChevronUp } from 'lucide-react-native';
import { Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DateHero } from '@/components/calendar/DateHero';
import { MonthSection } from '@/components/calendar/MonthSection';
import { OccasionList } from '@/components/calendar/OccasionList';
import { TopBar } from '@/components/calendar/TopBar';
import { AppText } from '@/components/common/AppText';
import { Button } from '@/components/common/Button';
import { EmptyState, LoadingState } from '@/components/common/States';
import { AgendaRow } from '@/components/events/AgendaRow';
import { HourStrip } from '@/components/events/HourStrip';
import { useApp } from '@/features/app/AppProvider';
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
  const isWide = useIsWide();
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const today = useToday();
  const { weekStart, calendar } = usePreferences();
  const { selectedDay, isCollapsed, select, showMonth, moveMonth, goToToday, toggleCollapsed } = useCalendarStore();
  const categories = useCategories();
  const { agendaStyle } = useApp().settings;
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
  const isTiny = height < 700;

  const topBar = <TopBar showsToday={selectedDay !== today} onToday={goToToday} onMove={(months) => moveMonth(months, calendar)} onSearch={search} onCreate={() => create()} onSettings={() => router.push('/settings')} />;
  const dayList = (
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
        <EmptyState isPlain title={t.nothingPlanned} message={selectedDay < today ? t.pastDay : t.quietDay}>
          {(isWide || !isShort) && <Button kind="outline" label={t.addEvent} onPress={() => create()} />}
        </EmptyState>
      ) : (
        <>
          {agendaStyle === 'hours' && <HourStrip events={agenda.events} categories={categories} day={selectedDay} />}
          {agenda.events.map((event) => (
            <AgendaRow key={event.id} event={event} day={selectedDay} category={categories.find((c) => c.id === event.categoryId)} onPress={() => router.push({ pathname: '/event/[id]', params: { id: event.id } })} />
          ))}
        </>
      )}
    </ScrollView>
  );
  const calendarSection = (
    <>
      <DateHero day={selectedDay} isToday={selectedDay === today} calendar={calendar} numeralSize={isWide ? 168 : isTiny ? 72 : isShort ? 92 : 116} />
      <View style={{ height: isWide ? space.xxl : isTiny ? 0 : isShort ? space.md : space.xl }} />
      <MonthSection
        isCollapsed={collapsed}
        selectedDay={selectedDay}
        today={today}
        weekStart={weekStart}
        calendar={calendar}
        rowHeight={isWide ? 62 : isTiny ? 42 : isShort ? 46 : 50}
        events={month.days}
        categories={categories}
        occasions={occasions}
        onSelect={select}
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
        {dayList}
      </View>
    );
  }
  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <View style={styles.side}>{topBar}</View>
      {dayList}
      {/* Within reach of the thumb: the calendar along the bottom edge, and the chosen date on top of it. */}
      <View style={[styles.side, { paddingBottom: Math.max(insets.bottom, space.sm) }]}>
        <Pressable accessibilityRole="button" accessibilityLabel={collapsed ? t.showMonth : t.showWeek} aria-expanded={!collapsed} onPress={toggleCollapsed} hitSlop={{ top: 6, bottom: 6 }} style={styles.fold}>
          {collapsed ? <ChevronUp size={18} color={styles.foldIcon.color} strokeWidth={1.6} /> : <ChevronDown size={18} color={styles.foldIcon.color} strokeWidth={1.6} />}
        </Pressable>
        {calendarSection}
      </View>
    </View>
  );
}

const useStyles = themedStyles((c) => ({
  screen: { flex: 1 },
  wide: { flexDirection: 'row' },
  side: { paddingHorizontal: space.lg },
  calendarWide: { width: '50%', maxWidth: 540, padding: space.xxl, paddingTop: space.md, borderEndWidth: 1, borderColor: c.border },
  fold: { height: 28, alignItems: 'center', justifyContent: 'center' },
  foldIcon: { color: c.muted },
  agenda: { flex: 1 },
  agendaContent: { flexGrow: 1, paddingHorizontal: space.lg, paddingBottom: space.md },
  agendaWide: { padding: space.xxl, paddingTop: space.xxl, maxWidth: 680 },
  count: { paddingBottom: space.sm },
}));
