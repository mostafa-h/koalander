import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { useStrings } from '@/i18n/LanguageProvider';
import { themedStyles } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';
import { readColor } from '@/utils/color';

import { AppText } from './AppText';
import { TextField } from './TextField';

const SWATCHES = ['#FAF9E0', '#FFFFFF', '#1A1A1A', '#F4653B', '#F2B632', '#95C13D', '#2FA58E', '#3E8EDE', '#8E6BD8', '#E3597F'];

export interface Swatch {
  color: string;
  name: string;
}

type Props = { label: string; swatches?: readonly Swatch[] } & (
  | { value: string; allowsAuto?: false; onChange: (color: string) => void }
  /** `null` lets the app choose. */
  | { value: string | null; allowsAuto: true; onChange: (color: string | null) => void }
);

/** A few ready colors, and a code for any other. */
export function ColorField(props: Props) {
  const { label, value } = props;
  const styles = useStyles();
  const t = useStrings();
  const [draft, setDraft] = useState<string | null>(null);
  const swatches = props.swatches ?? SWATCHES.map((color, index) => ({ color, name: t.colorNames[index] ?? color }));
  const isWrong = draft !== null && readColor(draft) === null;
  return (
    <View style={styles.field}>
      <AppText variant="label">{label}</AppText>
      <View role="radiogroup" aria-label={label} style={styles.swatches}>
        {props.allowsAuto && (
          <Pressable
            role="radio"
            aria-checked={value === null}
            accessibilityLabel={t.automatic}
            onPress={() => {
              setDraft(null);
              props.onChange(null);
            }}
            style={[styles.ring, value === null && styles.chosen]}
          >
            <View style={[styles.swatch, styles.auto]}>
              <View style={styles.half} />
            </View>
          </Pressable>
        )}
        {swatches.map(({ color, name }) => (
          <Pressable
            key={color}
            role="radio"
            aria-checked={color === value}
            accessibilityLabel={name}
            onPress={() => {
              setDraft(null);
              props.onChange(color);
            }}
            style={[styles.ring, color === value && styles.chosen]}
          >
            <View style={[styles.swatch, { backgroundColor: color }]} />
          </Pressable>
        ))}
      </View>
      <TextField
        label={t.colorCode}
        value={draft ?? value ?? ''}
        maxLength={7}
        autoCapitalize="characters"
        autoCorrect={false}
        error={isWrong ? t.badColor : undefined}
        style={styles.code}
        onChangeText={(text) => {
          setDraft(text);
          const color = readColor(text);
          if (color) props.onChange(color);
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
  auto: { overflow: 'hidden', backgroundColor: '#F0F0F0' },
  half: { position: 'absolute', top: 0, bottom: 0, left: 0, width: '50%', backgroundColor: '#2B2B2B' },
  code: { maxWidth: 140, writingDirection: 'ltr' },
}));
