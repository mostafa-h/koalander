import { useRouter } from 'expo-router';

import { OccasionList } from '@/components/calendar/OccasionList';
import { useApp } from '@/features/app/AppProvider';
import { useCategories } from '@/features/categories/useCategories';
import { useDayEvents } from '@/features/events/useEvents';
import { useOccasionsByDay } from '@/features/occasions/useOccasions';
import { useLanguage } from '@/i18n/LanguageProvider';
import { space } from '@/theme/tokens';
import type { DayKey } from '@/types/event';
import { useToday } from '@/utils/useToday';

import { AppText } from '../common/AppText';
import { Button } from '../common/Button';
import { EmptyState, LoadingState } from '../common/States';
import { AgendaRow } from './AgendaRow';
import { HourStrip } from './HourStrip';

interface Props {
  day: DayKey;
  isWide: boolean;
  /** Offers to add an event to an empty day. */
  hasRoom: boolean;
  onCreate: (day: DayKey) => void;
}

/** What a day holds: its occasions and events. */
export function DayEvents({ day, isWide, hasRoom, onCreate }: Props) {
  const router = useRouter();
  const { t, digits } = useLanguage();
  const today = useToday();
  const categories = useCategories();
  const { agendaStyle } = useApp().settings;
  const occasions = useOccasionsByDay(day, day).get(day) ?? [];
  const { data, events, failed, isCurrent } = useDayEvents(day);
  const count = events.length;
  return (
    <>
      {isWide && count > 0 && <AppText variant="heading" style={{ paddingBottom: space.sm }}>{t.events(digits(count), count === 1)}</AppText>}
      <OccasionList occasions={occasions} />
      {failed ? (
        <EmptyState title={t.dayFailed} message={t.reopen} />
      ) : !isCurrent ? (
        data === undefined ? <LoadingState /> : null
      ) : count === 0 ? (
        <EmptyState isPlain title={t.nothingPlanned} message={day < today ? t.pastDay : t.quietDay}>
          {hasRoom && <Button kind="outline" label={t.addEvent} onPress={() => onCreate(day)} />}
        </EmptyState>
      ) : (
        <>
          {agendaStyle === 'hours' && <HourStrip events={events} categories={categories} day={day} />}
          {events.map((event) => (
            <AgendaRow key={event.id} event={event} day={day} category={categories.find((c) => c.id === event.categoryId)} onPress={() => router.push({ pathname: '/event/[id]', params: { id: event.id } })} />
          ))}
        </>
      )}
    </>
  );
}
