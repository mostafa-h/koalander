import { Pressable, View } from 'react-native';

import { timeOnDay } from '@/features/events/describe';
import { useLanguage } from '@/i18n/LanguageProvider';
import { themedStyles, useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';
import type { CalendarEvent, Category, DayKey } from '@/types/event';

import { AppText } from '../common/AppText';

interface Props {
  event: CalendarEvent;
  day: DayKey;
  category: Category | undefined;
  hour24: boolean;
  onPress: () => void;
}

export function EventRow({ event, day, category, hour24, onPress }: Props) {
  const styles = useStyles();
  const { colors } = useTheme();
  const language = useLanguage();
  const time = timeOnDay(event, day, hour24, language);
  const spoken = [event.title, time.start + (time.end ? ` ${language.t.to} ${time.end}` : ''), category?.name].filter(Boolean).join(language.listSeparator);
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={spoken} onPress={onPress} style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
      <View style={styles.time}>
        <AppText variant="small">{time.start}</AppText>
        {time.end !== null && <AppText variant="small" color="muted">{time.end}</AppText>}
      </View>
      <View style={[styles.bar, { backgroundColor: category ? colors.category[category.color] : colors.muted }]} />
      <View style={styles.body}>
        <AppText variant="label" numberOfLines={2}>{event.title}</AppText>
        {event.description !== '' && <AppText variant="small" color="muted" numberOfLines={1}>{event.description.replace(/\s+/g, ' ')}</AppText>}
      </View>
    </Pressable>
  );
}

const useStyles = themedStyles((c) => ({
  row: { flexDirection: 'row', gap: space.md, minHeight: 60, paddingVertical: space.md, borderBottomWidth: 1, borderColor: c.border },
  pressed: { opacity: 0.6 },
  time: { width: 64, paddingTop: 2 },
  bar: { width: 3, borderRadius: radius.pill },
  body: { flex: 1, gap: 2, justifyContent: 'center' },
}));
