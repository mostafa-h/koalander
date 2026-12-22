import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { useStrings } from '@/i18n/LanguageProvider';
import { themedStyles } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';
import { readColor } from '@/utils/color';

import { AppText } from '../common/AppText';
import { TextField } from '../common/TextField';

const SWATCHES = ['#FAF9E0', '#FFFFFF', '#1A1A1A', '#F4653B', '#F2B632', '#95C13D', '#2FA58E', '#3E8EDE', '#8E6BD8', '#E3597F'];

/** A few ready colors, and a code for any other. */
export function ColorField({ label, value, onChange }: { label: string; value: string; onChange: (color: string) => void }) {
  const styles = useStyles();
  const t = useStrings();
  const [draft, setDraft] = useState<string | null>(null);
  const isWrong = draft !== null && readColor(draft) === null;
  return (
    <View style={styles.field}>
      <AppText variant="label">{label}</AppText>
      <View role="radiogroup" aria-label={label} style={styles.swatches}>
        {SWATCHES.map((color, index) => (
          <Pressable
            key={color}
            role="radio"
            aria-checked={color === value}
            accessibilityLabel={t.colorNames[index]}
            onPress={() => {
              setDraft(null);
              onChange(color);
            }}
            style={[styles.ring, color === value && styles.chosen]}
          >
            <View style={[styles.swatch, { backgroundColor: color }]} />
          </Pressable>
        ))}
      </View>
      <TextField
        label={t.colorCode}
        value={draft ?? value}
        maxLength={7}
        autoCapitalize="characters"
        autoCorrect={false}
        error={isWrong ? t.badColor : undefined}
        style={styles.code}
        onChangeText={(text) => {
          setDraft(text);
          const color = readColor(text);
          if (color) onChange(color);
        }}
        onBlur={() => setDraft(null)}
      />
    </View>
  );
}

const useStyles = themedStyles((c) => ({
  field: { gap: space.sm },
  swatches: { flexDirection: 'row', flexWrap: 'wrap' },
  ring: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: radius.pill, borderWidth: 2, borderColor: 'transparent' },
  chosen: { borderColor: c.text },
  swatch: { width: 32, height: 32, borderRadius: radius.pill, borderWidth: 1, borderColor: c.border },
  code: { maxWidth: 140, writingDirection: 'ltr' },
}));
