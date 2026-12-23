import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';

import type { ClockFace, DayFace } from '@/features/clock/clockFace';
import { useStrings } from '@/i18n/LanguageProvider';
import { themedStyles } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

import { AppText } from '../common/AppText';

interface Props<F> {
  faces: readonly F[];
  value: F;
  onChange: (face: F) => void;
  /** Shows a face in its own digits. */
  sample: (face: F, color: string, accent: string) => ReactNode;
}

export function FontField<F extends ClockFace | DayFace>({ faces, value, onChange, sample }: Props<F>) {
  const styles = useStyles();
  const t = useStrings();
  const names: Record<ClockFace | DayFace, string> = { inter: 'Inter', aladin: 'Aladin', arizonia: 'Arizonia', imperial: 'Imperial Script', bitcount: 'Bitcount', koalander: 'Koalander', latin: 'Abril Fatface', persian: t.persianDigits };
  return (
    <View style={styles.field}>
      <AppText variant="label">{t.font}</AppText>
      <View role="radiogroup" aria-label={t.font} style={styles.faces}>
        {faces.map((face) => (
          <Pressable key={face} role="radio" aria-checked={face === value} accessibilityLabel={names[face]} onPress={() => onChange(face)} style={[styles.face, face === value && styles.chosen]}>
            {sample(face, styles.digits.color, styles.dots.color)}
            <AppText variant="small" style={styles.name}>{names[face]}</AppText>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const useStyles = themedStyles((c) => ({
  field: { gap: space.sm },
  faces: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  face: { width: 102, alignItems: 'center', gap: space.xs, paddingVertical: space.md, paddingHorizontal: space.xs, borderRadius: radius.md, borderWidth: 2, borderColor: c.border },
  chosen: { borderColor: c.text },
  digits: { color: c.text },
  dots: { color: c.accent },
  name: { textAlign: 'center' },
}));
