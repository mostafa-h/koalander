import { View } from 'react-native';

import { useStrings } from '@/i18n/LanguageProvider';
import { themedStyles } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';
import type { DayOccasion } from '@/types/occasion';

import { AppText } from '../common/AppText';

/** What the day is known for, shown above its events. */
export function OccasionList({ occasions }: { occasions: DayOccasion[] }) {
  const styles = useStyles();
  const t = useStrings();
  if (occasions.length === 0) return null;
  return (
    <View style={styles.list}>
      {occasions.map((occasion) => (
        <View key={occasion.key} style={styles.row} accessible>
          <View style={styles.mark} />
          <AppText variant="label" style={styles.name}>{occasion.name}</AppText>
          {occasion.isHoliday && <AppText variant="small" color="muted">{t.holiday}</AppText>}
        </View>
      ))}
    </View>
  );
}

const useStyles = themedStyles((c) => ({
  list: { gap: space.sm, paddingVertical: space.md, borderBottomWidth: 1, borderColor: c.border },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  mark: { width: 9, height: 9, borderRadius: radius.pill, borderWidth: 2, borderColor: c.accent },
  name: { flex: 1 },
}));
