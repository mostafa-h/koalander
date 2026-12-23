import { Pressable, View } from 'react-native';

import { themedStyles } from '@/theme/ThemeProvider';
import { radius, space, TOUCH } from '@/theme/tokens';

import { AppText } from './AppText';

interface Props<T> {
  label: string;
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  /** Switches what is shown below, instead of choosing a setting. */
  isTabs?: boolean;
}

export function Segmented<T extends string | number | null>({ label, options, value, onChange, isTabs = false }: Props<T>) {
  const styles = useStyles();
  return (
    <View accessibilityRole={isTabs ? 'tablist' : 'radiogroup'} accessibilityLabel={label} style={styles.track}>
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={String(option.value)}
            accessibilityRole={isTabs ? 'tab' : 'radio'}
            accessibilityLabel={option.label}
            {...(isTabs ? { 'aria-selected': selected } : { 'aria-checked': selected })}
            onPress={() => onChange(option.value)}
            style={[styles.option, options.length > 3 && styles.fitted, selected && styles.selected]}
          >
            <AppText variant="label" color={selected ? 'onPrimary' : 'muted'} numberOfLines={1}>{option.label}</AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

const useStyles = themedStyles((c) => ({
  track: { flexDirection: 'row', borderWidth: 1, borderColor: c.border, borderRadius: radius.pill, padding: 3, gap: 3 },
  option: { flex: 1, minHeight: TOUCH - 8, alignItems: 'center', justifyContent: 'center', borderRadius: radius.pill, paddingHorizontal: space.xs, borderWidth: 1, borderColor: 'transparent' },
  // Long words get more room than short ones.
  fitted: { flexGrow: 1, flexShrink: 1, flexBasis: 'auto' },
  selected: { backgroundColor: c.primary, borderColor: c.primary },
}));
