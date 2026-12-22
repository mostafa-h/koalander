import type { ComponentRef, Ref } from 'react';
import { TextInput, View, type TextInputProps } from 'react-native';

import { textStyleFor, useLanguage } from '@/i18n/LanguageProvider';
import { themedStyles, useTheme } from '@/theme/ThemeProvider';
import { radius, space, TOUCH, typography } from '@/theme/tokens';

import { AppText } from './AppText';

interface Props extends Omit<TextInputProps, 'ref'> {
  label: string;
  /** Keeps the label for screen readers only. */
  hideLabel?: boolean;
  error?: string;
  ref?: Ref<ComponentRef<typeof TextInput>>;
}

export function TextField({ label, hideLabel = false, error, style, multiline, ...props }: Props) {
  const styles = useStyles();
  const { colors } = useTheme();
  const language = useLanguage();
  return (
    <View style={styles.wrap}>
      {!hideLabel && <AppText variant="caption" color="muted">{label}</AppText>}
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={colors.muted}
        selectionColor={colors.primary}
        maxFontSizeMultiplier={1.6}
        multiline={multiline}
        {...props}
        style={textStyleFor(language, styles.input, [multiline && styles.multiline, error !== undefined && styles.invalid, style])}
      />
      {error !== undefined && <AppText variant="small" color="danger" accessibilityLiveRegion="polite">{error}</AppText>}
    </View>
  );
}

const useStyles = themedStyles((c) => ({
  wrap: { gap: space.xs },
  input: {
    minHeight: TOUCH,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: radius.md,
    backgroundColor: c.surface,
    color: c.text,
    fontFamily: typography.body.fontFamily,
    fontSize: typography.body.fontSize,
  },
  multiline: { minHeight: 112, textAlignVertical: 'top', paddingVertical: space.md },
  invalid: { borderColor: c.danger },
}));
