import { useLocalSearchParams } from 'expo-router';

import { ModalFrame } from '@/components/common/ModalFrame';
import { EmptyState, LoadingState } from '@/components/common/States';
import { EventForm } from '@/components/events/EventForm';
import { eventToValues } from '@/features/events/eventForm';
import { useEvent } from '@/features/events/useEvents';
import { useStrings } from '@/i18n/LanguageProvider';

export default function EditEventScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const t = useStrings();
  const { data: event, isCurrent } = useEvent(id);
  if (event) return <EventForm eventId={event.id} initialValues={eventToValues(event)} />;
  return <ModalFrame title={t.editEvent}>{isCurrent ? <EmptyState title={t.eventGone} /> : <LoadingState />}</ModalFrame>;
}
