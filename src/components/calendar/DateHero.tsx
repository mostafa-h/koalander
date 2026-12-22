import type { ReactNode } from 'react';
import { View } from 'react-native';
import Animated, { FadeIn, ReduceMotion } from 'react-native-reanimated';

import { useLanguage } from '@/i18n/LanguageProvider';
import { themedStyles } from '@/theme/ThemeProvider';
import { font, space } from '@/theme/tokens';
import type { DayKey } from '@/types/event';
import { formatDay, gregorian, type CalendarSystem } from '@/utils/calendarSystem';
import { fromDayKey } from '@/utils/days';

import { AppText } from '../common/AppText';

interface Props {
  day: DayKey;
  isToday: boolean;
  calendar: CalendarSystem;
  numeralSize: number;
  actions: ReactNode;
}

/** The chosen date, set very large. */
export function DateHero({ day, isToday, calendar, numeralSize, actions }: Props) {
  const styles = useStyles();
  const language = useLanguage();
  const parts = calendar.partsOf(day);
  // People planning in Shamsi often need the Gregorian date too.
  const alternate = calendar.id === 'gregorian' ? null : formatDay(day, gregorian, language, { month: 'short', year: true });
  return (
    <View>
      <View style={styles.actions}>{actions}</View>
      <View accessible accessibilityRole="header" accessibilityLabel={[isToday && language.t.today, formatDay(day, calendar, language, { weekday: 'long', year: true }), alternate].filter(Boolean).join(language.listSeparator)} accessibilityLiveRegion="polite">
        <Animated.View key={day} entering={FadeIn.duration(160).reduceMotion(ReduceMotion.System)}>
          {/* Persian digits are drawn smaller than Latin ones at the same size. */}
          <AppText maxFontSizeMultiplier={1} style={[styles.numeral, { fontSize: numeralSize * (language.isRTL ? 1.14 : 1), lineHeight: numeralSize, letterSpacing: -numeralSize * 0.035 }]}>{language.digits(parts.day)}</AppText>
        </Animated.View>
        <View style={styles.names}>
          <View style={styles.month}>
            <AppText variant="title" numberOfLines={1} maxFontSizeMultiplier={1.2} style={styles.caps}>{language.months[calendar.id][parts.month - 1]}</AppText>
            <AppText variant="light" color="muted" maxFontSizeMultiplier={1.2}>{language.digits(parts.year)}</AppText>
          </View>
          <View style={styles.weekday}>
            <AppText variant="title" color="muted" maxFontSizeMultiplier={1.2}>{language.shortWeekdays[fromDayKey(day).getDay()]}</AppText>
            {alternate !== null && <AppText variant="body" color="muted" maxFontSizeMultiplier={1.2}>{alternate}</AppText>}
          </View>
        </View>
      </View>
    </View>
  );
}

const useStyles = themedStyles((c) => ({
  actions: { position: 'absolute', top: 0, end: -space.sm, zIndex: 1, flexDirection: 'row', alignItems: 'center' },
  numeral: { fontFamily: font.heading, color: c.accent, includeFontPadding: false, marginStart: -4 },
  names: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: space.md, marginTop: space.xs },
  month: { flexShrink: 1 },
  weekday: { alignItems: 'flex-end' },
  caps: { textTransform: 'uppercase' },
}));
