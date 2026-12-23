import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';

import { themedStyles } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

import { AppText } from '../common/AppText';

interface Props<T> {
  label: string;
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  /** Shows what an option looks like. */
  sample: (value: T, color: string, accent: string) => ReactNode;
}

/** A choice between things that are better seen than named. */
export function TileField<T extends string>({ label, options, value, onChange, sample }: Props<T>) {
  const styles = useStyles();
  return (
    <View style={styles.field}>
      <AppText variant="label">{label}</AppText>
      <View role="radiogroup" aria-label={label} style={styles.tiles}>
        {options.map((option) => (
          <Pressable key={option.value} role="radio" aria-checked={option.value === value} accessibilityLabel={option.label} onPress={() => onChange(option.value)} style={[styles.tile, option.value === value && styles.chosen]}>
            <View aria-hidden importantForAccessibility="no-hide-descendants" style={styles.sample}>{sample(option.value, styles.ink.color, styles.accent.color)}</View>
            <AppText variant="small" style={styles.name}>{option.label}</AppText>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const useStyles = themedStyles((c) => ({
  field: { gap: space.sm },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  tile: { width: 102, alignItems: 'center', gap: space.xs, paddingVertical: space.md, paddingHorizontal: space.xs, borderRadius: radius.md, borderWidth: 2, borderColor: c.border },
  chosen: { borderColor: c.text },
  sample: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  ink: { color: c.text },
  accent: { color: c.accent },
  name: { textAlign: 'center' },
}));
