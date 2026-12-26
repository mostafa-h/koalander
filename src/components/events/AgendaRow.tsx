import { Sun } from 'lucide-react-native';
import { Pressable, View } from 'react-native';

import { useApp } from '@/features/app/AppProvider';
import { useCorner } from '@/features/appearance/dayShape';
import { clockOnDay, spokenEvent, timeOnDay } from '@/features/events/describe';
import { usePreferences } from '@/features/settings/usePreferences';
import { Directed, useLanguage } from '@/i18n/LanguageProvider';
import { themedStyles, useTheme } from '@/theme/ThemeProvider';
import { font, radius, space } from '@/theme/tokens';
import type { CalendarEvent, Category, DayKey } from '@/types/event';

import { AppText } from '../common/AppText';

interface Props {
  event: CalendarEvent;
  day: DayKey;
  category: Category | undefined;
  onPress: () => void;
}

const DISC = 38;

/** One event of a day, with its start time set large or in a circle, as chosen in the settings. */
export function AgendaRow({ event, day, category, onPress }: Props) {
  const styles = useStyles();
  const corner = useCorner();
  const { colors } = useTheme();
  const language = useLanguage();
  const { hour24 } = usePreferences();
  const isBig = useApp().settings.agendaStyle === 'times';
  const color = category ? colors.category[category.color] : colors.muted;
  const time = timeOnDay(event, day, hour24, language);
  const clock = clockOnDay(event, day, hour24, language);
  // Beside a large start time only the end is news.
  const when = !isBig ? [time.start, time.end].filter(Boolean).join(clock ? ` ${language.t.dash} ` : ' ') : clock && time.end ? `${language.t.until} ${time.end}` : null;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={spokenEvent(event, day, hour24, language, category?.name)} onPress={onPress} style={({ pressed }) => [styles.row, isBig && styles.bigRow, pressed && styles.pressed]}>
      {!isBig ? (
        <View style={[styles.disc, { backgroundColor: color, borderRadius: corner(DISC) }]}>
          {clock ? <AppText maxFontSizeMultiplier={1} color="onPrimary" style={styles.discHour}>{clock.hour}</AppText> : <Sun size={19} color={colors.onPrimary} strokeWidth={2} />}
        </View>
      ) : clock ? (
        // Hours stand left of minutes in every language.
        <View style={styles.time}>
          <Directed isRTL={false} style={styles.clock}>
            <AppText maxFontSizeMultiplier={1} style={styles.hour}>{clock.hour}</AppText>
            <View style={styles.rest}>
              <AppText maxFontSizeMultiplier={1} color="muted" style={styles.minute}>{clock.minute}</AppText>
              {clock.half !== null && <AppText maxFontSizeMultiplier={1} variant="caption" color="muted">{clock.half}</AppText>}
            </View>
          </Directed>
        </View>
      ) : (
        <View style={styles.time}>
          <AppText variant="heading" maxFontSizeMultiplier={1.2}>{time.start}</AppText>
          {time.end !== null && <AppText variant="heading" color="muted" maxFontSizeMultiplier={1.2}>{time.end}</AppText>}
        </View>
      )}
      <View style={styles.body}>
        <AppText variant={isBig ? 'heading' : 'label'} numberOfLines={2} style={!isBig && styles.title}>{event.title}</AppText>
        {when !== null && <AppText variant="small" color="muted">{when}</AppText>}
        {event.description !== '' && <AppText variant="small" color="muted" numberOfLines={1}>{event.description.replace(/\s+/g, ' ')}</AppText>}
      </View>
      {isBig && <View style={[styles.dot, { backgroundColor: color }]} />}
    </Pressable>
  );
}

const useStyles = themedStyles((c) => ({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 50, paddingVertical: space.xs },
  bigRow: { minHeight: 68, borderTopWidth: 1, borderColor: c.border },
  pressed: { opacity: 0.6 },
  time: { width: 108, alignItems: 'flex-start' },
  clock: { flexDirection: 'row' },
  hour: { fontFamily: font.heading, fontSize: 52, lineHeight: 56, letterSpacing: -2, includeFontPadding: false },
  rest: { marginStart: 4, paddingTop: 6 },
  minute: { fontFamily: font.heading, fontSize: 18, lineHeight: 20, includeFontPadding: false },
  disc: { width: DISC, height: DISC, alignItems: 'center', justifyContent: 'center' },
  discHour: { fontFamily: font.heading, fontSize: 16, lineHeight: 20, textAlign: 'center', includeFontPadding: false },
  body: { flex: 1, justifyContent: 'center' },
  title: { fontFamily: font.semibold },
  dot: { width: 12, height: 12, borderRadius: radius.pill },
}));
