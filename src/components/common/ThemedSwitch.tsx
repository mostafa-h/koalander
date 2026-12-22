import { Platform, Switch } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';

export function ThemedSwitch({ label, value, onChange }: { label: string; value: boolean; onChange: (value: boolean) => void }) {
  const { colors } = useTheme();
  return (
    <Switch
      accessibilityLabel={label}
      value={value}
      onValueChange={onChange}
      trackColor={{ false: colors.secondary, true: colors.accent }}
      thumbColor={colors.surface}
      {...(Platform.OS === 'web' ? { activeThumbColor: colors.surface } : null)}
    />
  );
}
