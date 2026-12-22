import { Pressable, View } from 'react-native';

import { useStrings } from '@/i18n/LanguageProvider';
import { themedStyles, useTheme } from '@/theme/ThemeProvider';
import { radius, space, TOUCH } from '@/theme/tokens';
import type { Category } from '@/types/event';

import { AppText } from '../common/AppText';

interface Props {
  categories: Category[];
  value: string | null;
  onChange: (id: string | null) => void;
}

export function CategoryPicker({ categories, value, onChange }: Props) {
  const styles = useStyles();
  const { colors } = useTheme();
  const t = useStrings();
  const options = [{ id: null, name: t.noCategory, dot: colors.muted }, ...categories.map((c) => ({ id: c.id, name: c.name, dot: colors.category[c.color] }))];
  return (
    <View style={styles.wrap}>
      <AppText variant="caption" color="muted">{t.category}</AppText>
      <View style={styles.chips} accessibilityRole="radiogroup" accessibilityLabel={t.category}>
        {options.map((option) => {
          const selected = option.id === value;
          return (
            <Pressable key={option.id ?? 'none'} accessibilityRole="radio" accessibilityLabel={option.name} aria-checked={selected} onPress={() => onChange(option.id)} style={[styles.chip, selected && { borderColor: option.dot, backgroundColor: colors.surface }]}>
              <View style={[styles.dot, { backgroundColor: option.dot }]} />
              <AppText variant="label" color={selected ? 'text' : 'muted'}>{option.name}</AppText>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const useStyles = themedStyles((c) => ({
  wrap: { gap: space.sm },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  chip: { minHeight: TOUCH, flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingHorizontal: space.md + 2, borderRadius: radius.pill, borderWidth: 1, borderColor: c.border },
  dot: { width: 9, height: 9, borderRadius: radius.pill },
}));
