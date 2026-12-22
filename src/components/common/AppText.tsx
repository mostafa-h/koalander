import { Text, type TextProps } from 'react-native';

import { textStyleFor, useLanguage } from '@/i18n/LanguageProvider';
import { useTheme } from '@/theme/ThemeProvider';
import { typography, type TextVariant } from '@/theme/tokens';

interface Props extends TextProps {
  variant?: TextVariant;
  color?: 'text' | 'muted' | 'primary' | 'onPrimary' | 'onAccent' | 'danger';
}

export function AppText({ variant = 'body', color = 'text', style, ...props }: Props) {
  const { colors } = useTheme();
  const language = useLanguage();
  return <Text maxFontSizeMultiplier={1.6} {...props} style={textStyleFor(language, { ...typography[variant], color: colors[color] }, style)} />;
}
