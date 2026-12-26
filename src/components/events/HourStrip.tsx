import { useState } from 'react';
import { View } from 'react-native';

import { useCorner } from '@/features/appearance/dayShape';
import { dayHours } from '@/features/events/dayHours';
import { usePreferences } from '@/features/settings/usePreferences';
import { Directed, useLanguage } from '@/i18n/LanguageProvider';
import { themedStyles, useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';
import type { CalendarEvent, Category, DayKey } from '@/types/event';
import { atMinutes } from '@/utils/time';
import { useMinute } from '@/utils/useMinute';

import { AppText } from '../common/AppText';

const GAP = 4;
const LARGEST = 24;

/** The hours of a day as circles like those of the calendar: gone, to come, or taken by an event. The list below says the same in words. */
export function HourStrip({ events, categories, day }: { events: CalendarEvent[]; categories: Category[]; day: DayKey }) {
  const styles = useStyles();
  const corner = useCorner();
  const { colors } = useTheme();
  const { digits, isRTL } = useLanguage();
  const { hour24 } = usePreferences();
  const [width, setWidth] = useState(0);
  const now = useMinute();
  const runs = dayHours(events, day);
  const first = runs[0]?.from ?? 0;
  const count = (runs.at(-1)?.to ?? 0) - first;
  const size = Math.min(LARGEST, (width - GAP * (count - 1)) / count);
  const colorOf = (event: CalendarEvent) => {
    const category = categories.find((c) => c.id === event.categoryId);
    return category ? colors.category[category.color] : colors.muted;
  };
  return (
    <View testID="hours" aria-hidden importantForAccessibility="no-hide-descendants" onLayout={(event) => setWidth(event.nativeEvent.layout.width)} style={styles.strip}>
      {width > 0 && (
        <Directed isRTL={isRTL}>
          <View style={styles.hours}>
            {runs.map(({ from, to, event }) => {
              const isNow = now >= atMinutes(day, from * 60) && now < atMinutes(day, to * 60);
              const isGone = now >= atMinutes(day, to * 60);
              return (
                <View key={from} style={{ width: (to - from) * (size + GAP) - GAP, height: size, borderRadius: corner(size), backgroundColor: event ? colorOf(event) : isGone ? colors.primary : colors.secondary }}>
                  {isNow && <View style={[styles.now, { borderRadius: corner(size + 8) }]} />}
                </View>
              );
            })}
          </View>
          <View style={styles.hours}>
            {Array.from({ length: count }, (_, i) => first + i).map((hour) => (
              <View key={hour} style={{ width: size, alignItems: 'center' }}>
                {(hour - first) % 5 === 0 && <AppText variant="caption" color="muted" numberOfLines={1} maxFontSizeMultiplier={1} style={styles.label}>{digits(hour24 ? hour : hour % 12 || 12)}</AppText>}
              </View>
            ))}
          </View>
        </Directed>
      )}
    </View>
  );
}

const useStyles = themedStyles((c) => ({
  strip: { minHeight: 52, paddingVertical: space.sm },
  hours: { flexDirection: 'row', gap: GAP },
  now: { position: 'absolute', top: -4, bottom: -4, start: -4, end: -4, borderWidth: 2, borderColor: c.accentInk },
  label: { width: 24, textAlign: 'center', marginTop: 5 },
}));
