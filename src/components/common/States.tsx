import type { ReactNode } from 'react';
import { ActivityIndicator, View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { useStrings } from '@/i18n/LanguageProvider';
import { themedStyles, useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';

import { AppText } from './AppText';

/** The app's koala, dozing: used where there is nothing to show. */
export function Koala({ size = 88 }: { size?: number }) {
  const { colors } = useTheme();
  const line = { stroke: colors.background, strokeWidth: 2.4, strokeLinecap: 'round', fill: 'none' } as const;
  return (
    <Svg width={size} height={size * 0.62} viewBox="8 22 84 58" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Circle cx={27} cy={38} r={15} fill={colors.primary} />
      <Circle cx={73} cy={38} r={15} fill={colors.primary} />
      <Circle cx={27} cy={38} r={7.5} fill={colors.background} opacity={0.4} />
      <Circle cx={73} cy={38} r={7.5} fill={colors.background} opacity={0.4} />
      <Rect x={25} y={28} width={50} height={50} rx={23} fill={colors.primary} />
      <Path d="M35.5 50 q4 3.6 8 0" {...line} />
      <Path d="M56.5 50 q4 3.6 8 0" {...line} />
      <Rect x={44.5} y={50} width={11} height={15} rx={5.5} fill={colors.accent} />
    </Svg>
  );
}

export function EmptyState({ title, message, children }: { title: string; message?: string; children?: ReactNode }) {
  const styles = useStyles();
  return (
    <View style={styles.center}>
      <Koala />
      <View style={styles.words}>
        <AppText variant="heading" style={styles.text}>{title}</AppText>
        {message !== undefined && <AppText variant="small" color="muted" style={styles.text}>{message}</AppText>}
      </View>
      {children}
    </View>
  );
}

export function LoadingState({ label }: { label?: string }) {
  const styles = useStyles();
  const { colors } = useTheme();
  const t = useStrings();
  return (
    <View style={styles.center} accessibilityLabel={label ?? t.loading} accessibilityRole="progressbar">
      <ActivityIndicator color={colors.primary} />
    </View>
  );
}

const useStyles = themedStyles(() => ({
  center: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', padding: space.xxl, gap: space.lg },
  words: { alignItems: 'center', gap: space.xs, maxWidth: 320 },
  text: { textAlign: 'center' },
}));
