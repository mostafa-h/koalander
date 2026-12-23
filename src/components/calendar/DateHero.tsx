import { View } from 'react-native';

import { useLanguage } from '@/i18n/LanguageProvider';
import { themedStyles } from '@/theme/ThemeProvider';
import { font, space, typography } from '@/theme/tokens';
import type { DayKey } from '@/types/event';
import { formatDay, gregorian, type CalendarSystem } from '@/utils/calendarSystem';
import { fromDayKey } from '@/utils/days';

import { AppText } from '../common/AppText';
import { RollingNumber } from '../common/RollingNumber';

interface Props {
  day: DayKey;
  isToday: boolean;
  calendar: CalendarSystem;
  numeralSize: number;
}

/** The chosen date, set very large. */
export function DateHero({ day, isToday, calendar, numeralSize }: Props) {
  const styles = useStyles();
  const language = useLanguage();
  const parts = calendar.partsOf(day);
  // People planning in Shamsi often need the Gregorian date too.
  const alternate = calendar.id === 'gregorian' ? null : formatDay(day, gregorian, language, { month: 'short', year: true });
  return (
    <View accessible accessibilityRole="header" accessibilityLabel={[isToday && language.t.today, formatDay(day, calendar, language, { weekday: 'long', year: true }), alternate].filter(Boolean).join(language.listSeparator)} accessibilityLiveRegion="polite">
        {/* Persian digits are drawn smaller than Latin ones at the same size. */}
        <RollingNumber value={parts.day} text={language.digits(parts.day)} height={numeralSize} maxFontSizeMultiplier={1} style={[styles.numeral, { fontSize: numeralSize * (language.isRTL ? 1.14 : 1), lineHeight: numeralSize, letterSpacing: -numeralSize * 0.035 }]} />
      <View style={styles.names}>
        <View style={styles.month}>
          <AppText variant="title" numberOfLines={1} maxFontSizeMultiplier={1.2} style={styles.caps}>{language.months[calendar.id][parts.month - 1]}</AppText>
          <RollingNumber value={parts.year} text={language.digits(parts.year)} height={typography.light.lineHeight} variant="light" color="muted" maxFontSizeMultiplier={1} />
        </View>
        <View style={styles.weekday}>
          <AppText variant="title" color="muted" maxFontSizeMultiplier={1.2}>{language.shortWeekdays[fromDayKey(day).getDay()]}</AppText>
          {alternate !== null && <AppText variant="body" color="muted" maxFontSizeMultiplier={1.2}>{alternate}</AppText>}
        </View>
      </View>
    </View>
  );
}

const useStyles = themedStyles((c) => ({
  numeral: { fontFamily: font.heading, color: c.accentInk, includeFontPadding: false, marginStart: -2 },
  names: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: space.md, marginTop: space.xs },
  month: { flexShrink: 1 },
  weekday: { alignItems: 'flex-end' },
  caps: { textTransform: 'uppercase' },
}));
