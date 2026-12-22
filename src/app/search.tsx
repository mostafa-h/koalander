import { useRouter } from 'expo-router';
import { useDeferredValue, useState } from 'react';
import { View } from 'react-native';

import { AppText } from '@/components/common/AppText';
import { ModalFrame } from '@/components/common/ModalFrame';
import { EmptyState } from '@/components/common/States';
import { TextField } from '@/components/common/TextField';
import { EventRow } from '@/components/events/EventRow';
import { useCategories } from '@/features/categories/useCategories';
import { useEventSearch } from '@/features/events/useEvents';
import { usePreferences } from '@/features/settings/usePreferences';
import { useLanguage } from '@/i18n/LanguageProvider';
import { space } from '@/theme/tokens';
import type { CalendarEvent, DayKey } from '@/types/event';
import { eventSpan } from '@/utils/calendar';
import { formatDay } from '@/utils/calendarSystem';

export default function SearchScreen() {
  const router = useRouter();
  const language = useLanguage();
  const { t } = language;
  const { hour24, calendar } = usePreferences();
  const categories = useCategories();
  const [text, setText] = useState('');
  const term = useDeferredValue(text.trim());
  const { data: found = [], isCurrent, failed } = useEventSearch(term);

  const days = new Map<DayKey, CalendarEvent[]>();
  for (const event of found) {
    const { first } = eventSpan(event);
    days.set(first, [...(days.get(first) ?? []), event]);
  }

  return (
    <ModalFrame title={t.search}>
      <TextField label={t.searchEvents} hideLabel placeholder={t.searchHint} value={text} onChangeText={setText} autoFocus autoCorrect={false} returnKeyType="search" />
      {term === '' ? null : failed ? (
        <EmptyState title={t.searchFailed} message={t.reopen} />
      ) : isCurrent && found.length === 0 ? (
        <EmptyState title={t.noMatches} message={t.noMatchesHelp} />
      ) : (
        [...days].map(([day, events]) => (
          <View key={day}>
            <AppText variant="label" color="muted" accessibilityRole="header" style={{ paddingBottom: space.xs }}>{formatDay(day, calendar, language, { weekday: 'long', year: true })}</AppText>
            {events.map((event) => (
              <EventRow key={event.id} event={event} day={day} hour24={hour24} category={categories.find((c) => c.id === event.categoryId)} onPress={() => router.push({ pathname: '/event/[id]', params: { id: event.id } })} />
            ))}
          </View>
        ))
      )}
    </ModalFrame>
  );
}
