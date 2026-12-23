import type { ReactNode } from 'react';
import { ActivityIndicator, View } from 'react-native';
import Svg, { Circle, Ellipse, Path } from 'react-native-svg';

import { useStrings } from '@/i18n/LanguageProvider';
import { themedStyles, useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';

import koala from '../../../assets/koala.json';
import { AppText } from './AppText';

/** The app's koala, drawn from the same paths as the icons. Small sizes leave out the fine lines. */
export function Koala({ size = 96 }: { size?: number }) {
  const { colors } = useTheme();
  const isSmall = size < 60;
  const line = { stroke: colors.text, strokeWidth: isSmall ? 17 : 10, strokeLinecap: 'round', strokeLinejoin: 'round', fill: 'none' } as const;
  const [noseX = 0, noseY = 0, noseWidth = 0, noseHeight = 0, turn = 0] = koala.nose;
  const [ringX = 0, ringY = 0, ringSize = 0] = koala.ring;
  const [nowX = 0, nowY = 0, nowSize = 0] = koala.now;
  return (
    <Svg width={size * 1.05} height={size} viewBox={koala.viewBox} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Circle cx={ringX} cy={ringY} r={ringSize} {...line} stroke={colors.category.moss} />
      <Circle cx={nowX} cy={nowY} r={nowSize} fill={colors.accent} />
      <Path d={koala.ear} {...line} fill={colors.surface} />
      <Path d={koala.body} fill={colors.surface} />
      {[...koala.lines, ...(isSmall ? [] : koala.fur)].map((d) => <Path key={d} d={d} {...line} />)}
      {koala.eyes.map(([x, y, rx, ry]) => <Ellipse key={x} cx={x} cy={y} rx={rx} ry={ry} fill={colors.text} />)}
      <Ellipse cx={noseX} cy={noseY} rx={noseWidth} ry={noseHeight} transform={`rotate(${turn} ${noseX} ${noseY})`} fill={colors.accent} />
    </Svg>
  );
}

interface EmptyProps {
  title: string;
  message?: string;
  /** Words only, without the koala. */
  isPlain?: boolean;
  children?: ReactNode;
}

export function EmptyState({ title, message, isPlain = false, children }: EmptyProps) {
  const styles = useStyles();
  return (
    <View style={[styles.center, isPlain && styles.plain]}>
      {!isPlain && <Koala />}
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
  plain: { padding: space.md },
  words: { alignItems: 'center', gap: space.xs, maxWidth: 320 },
  text: { textAlign: 'center' },
}));
