import { Text, type TextProps } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';
import { typography, type TextVariant } from '@/theme/tokens';

interface Props extends TextProps {
  variant?: TextVariant;
  color?: 'text' | 'muted' | 'primary' | 'onPrimary' | 'onAccent' | 'danger';
}

export function AppText({ variant = 'body', color = 'text', style, ...props }: Props) {
  const { colors } = useTheme();
  return <Text maxFontSizeMultiplier={1.6} {...props} style={[typography[variant], { color: colors[color] }, style]} />;
}
