import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { EventForm } from '@/components/events/EventForm';
import { ModalFrame } from '@/components/common/ModalFrame';
import { LoadingState } from '@/components/common/States';
import { newEventValues, suggestStart } from '@/features/events/eventForm';
import { useDayEvents } from '@/features/events/useEvents';
import { useStrings } from '@/i18n/LanguageProvider';
import type { DayKey } from '@/types/event';
import { toDayKey } from '@/utils/days';

const isDay = (value: string | undefined): value is DayKey => value !== undefined && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value));

export default function NewEventScreen() {
  const t = useStrings();
  const params = useLocalSearchParams<{ day?: string }>();
  // Fixed while the form is open, even if the clock moves on.
  const [now] = useState(() => Date.now());
  const day = isDay(params.day) ? params.day : toDayKey(now);
  const { events, isCurrent, failed } = useDayEvents(day);
  if (!isCurrent && !failed) return <ModalFrame title={t.newEvent}><LoadingState /></ModalFrame>;
  return <EventForm eventId={null} initialValues={newEventValues(day, suggestStart(day, events, now))} />;
}
