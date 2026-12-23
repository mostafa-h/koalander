import { View } from 'react-native';

import { useApp } from '@/features/app/AppProvider';
import { useStrings } from '@/i18n/LanguageProvider';
import { themedStyles } from '@/theme/ThemeProvider';
import { font, radius, space } from '@/theme/tokens';
import type { DayOccasion } from '@/types/occasion';

import { AppText } from '../common/AppText';

/** What the day is known for, above its events: a headline, or a quiet line when the hours are shown as circles. */
export function OccasionList({ occasions }: { occasions: DayOccasion[] }) {
  const styles = useStyles();
  const t = useStrings();
  const isBig = useApp().settings.agendaStyle === 'times';
  if (occasions.length === 0) return null;
  return (
    <View style={styles.list}>
      {occasions.map((occasion) => (
        <View key={occasion.key} style={styles.row} accessible>
          <View style={[styles.mark, isBig && styles.bigMark]} />
          <AppText variant={isBig ? 'title' : 'label'} maxFontSizeMultiplier={1.2} style={[styles.name, isBig ? styles.headline : styles.strong]}>{occasion.name}</AppText>
          {occasion.isHoliday && <AppText variant="small" color="muted">{t.holiday}</AppText>}
        </View>
      ))}
    </View>
  );
}

const useStyles = themedStyles((c) => ({
  list: { gap: space.xs, paddingVertical: space.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  mark: { width: 14, height: 14, borderRadius: radius.pill, borderWidth: 3, borderColor: c.accentInk },
  bigMark: { width: 20, height: 20, borderWidth: 4 },
  name: { flex: 1 },
  strong: { fontFamily: font.semibold },
  headline: { color: c.accentInk, textTransform: 'uppercase' },
}));
