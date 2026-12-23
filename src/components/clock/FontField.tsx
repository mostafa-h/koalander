import { Pressable, View } from 'react-native';

import { clockFace, type ClockFace } from '@/features/clock/clockFace';
import { useLanguage } from '@/i18n/LanguageProvider';
import { themedStyles } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';
import { CLOCK_FONTS, type ClockFont } from '@/types/settings';

import { AppText } from '../common/AppText';
import { ClockDigits } from './BigClock';

interface Props {
  value: ClockFont | null;
  onChange: (font: ClockFont | null) => void;
}

/** The faces of the clock, each shown in its own digits. */
export function FontField({ value, onChange }: Props) {
  const styles = useStyles();
  const { t, isRTL } = useLanguage();
  const names: Record<ClockFace, string> = { aladin: 'Aladin', arizonia: 'Arizonia', imperial: 'Imperial Script', bitcount: 'Bitcount', latin: 'Abril Fatface', persian: t.persianDigits };
  const faces: ClockFace[] = isRTL ? ['persian', ...CLOCK_FONTS] : [...CLOCK_FONTS];
  const chosen = clockFace(value, isRTL);
  return (
    <View style={styles.field}>
      <AppText variant="label">{t.font}</AppText>
      <View role="radiogroup" aria-label={t.font} style={styles.faces}>
        {faces.map((face) => (
          <Pressable key={face} role="radio" aria-checked={face === chosen} accessibilityLabel={names[face]} onPress={() => onChange(face === 'persian' ? null : face)} style={[styles.face, face === chosen && styles.chosen]}>
            <ClockDigits digits="1025" font={face} height={72} color={styles.digits.color} dotColor={styles.dots.color} />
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
