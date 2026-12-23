import type { LucideIcon } from 'lucide-react-native';
import type { ComponentType } from 'react';
import { ActivityIndicator, Pressable, View, type PressableProps } from 'react-native';

import { themedStyles, useTheme } from '@/theme/ThemeProvider';
import { radius, space, TOUCH } from '@/theme/tokens';

import { AppText } from './AppText';

interface ButtonProps extends Omit<PressableProps, 'style' | 'children'> {
  label: string;
  icon?: LucideIcon;
  kind?: 'primary' | 'outline' | 'plain' | 'danger';
  busy?: boolean;
}

export function Button({ label, icon: Icon, kind = 'primary', busy = false, disabled, ...props }: ButtonProps) {
  const styles = useStyles();
  const { colors } = useTheme();
  const textColor = kind === 'primary' ? 'onPrimary' : kind === 'danger' ? 'danger' : 'primary';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: disabled || busy, busy }}
      disabled={disabled || busy}
      {...props}
      style={({ pressed }) => [styles.button, kind === 'primary' && styles.primary, kind === 'outline' && styles.outline, (pressed || busy || disabled) && styles.dim]}
    >
      {busy ? <ActivityIndicator size="small" color={colors[textColor]} /> : Icon && <Icon size={18} color={colors[textColor]} strokeWidth={1.75} />}
      <AppText variant="label" color={textColor}>{label}</AppText>
    </Pressable>
  );
}

interface IconButtonProps extends Omit<PressableProps, 'style' | 'children'> {
  /** Read aloud by screen readers. */
  label: string;
  icon: ComponentType<{ size?: number; color?: string; strokeWidth?: number }>;
  tone?: 'text' | 'muted' | 'primary' | 'danger';
}

export function IconButton({ label, icon: Icon, tone = 'text', ...props }: IconButtonProps) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} {...props} style={({ pressed }) => [styles.icon, pressed && styles.dim]}>
      <View pointerEvents="none">
        <Icon size={21} color={colors[tone]} strokeWidth={1.6} />
      </View>
    </Pressable>
  );
}

const useStyles = themedStyles((c) => ({
  button: { minHeight: TOUCH, paddingHorizontal: space.lg + 2, borderRadius: radius.pill, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.sm },
  primary: { backgroundColor: c.primary },
  outline: { borderWidth: 1, borderColor: c.muted },
  icon: { width: TOUCH, height: TOUCH, alignItems: 'center', justifyContent: 'center', borderRadius: radius.pill },
  dim: { opacity: 0.6 },
}));
