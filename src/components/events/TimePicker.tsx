import { useRef, useState, type ComponentRef } from 'react';
import { Platform, Pressable, ScrollView, View } from 'react-native';

import { useLanguage } from '@/i18n/LanguageProvider';
import { themedStyles } from '@/theme/ThemeProvider';
import { radius, space, TOUCH } from '@/theme/tokens';
import { formatMinutes, MINUTES_PER_DAY, parseTime } from '@/utils/time';

import { AppText } from '../common/AppText';
import { TextField } from '../common/TextField';

interface Props {
  value: number;
  hour24: boolean;
  onChange: (minutes: number) => void;
  onDone: () => void;
}

const STEP = 15;
const OPTIONS = Array.from({ length: MINUTES_PER_DAY / STEP }, (_, i) => i * STEP);
const VISIBLE_ROWS = 4;

/** Type any time, or choose one from the list. */
export function TimePicker({ value, hour24, onChange, onDone }: Props) {
  const styles = useStyles();
  const language = useLanguage();
  const { t } = language;
  const [text, setText] = useState(() => formatMinutes(value, hour24, language));
  const list = useRef<ComponentRef<typeof ScrollView>>(null);
  const valid = parseTime(text) !== null;

  return (
    <View style={styles.wrap}>
      <TextField
        label={t.typeTime}
        value={text}
        autoFocus={Platform.OS === 'web'}
        selectTextOnFocus
        error={valid ? undefined : hour24 ? t.timeHint24 : t.timeHint12}
        onChangeText={(next) => {
          setText(next);
          const minutes = parseTime(next);
          if (minutes !== null) onChange(minutes);
        }}
        onSubmitEditing={() => valid && onDone()}
      />
      <ScrollView nestedScrollEnabled keyboardShouldPersistTaps="handled" ref={list} onLayout={() => list.current?.scrollTo({ y: Math.max(0, Math.floor(value / STEP) - 1) * TOUCH, animated: false })} style={styles.list}>
        {OPTIONS.map((minutes) => {
          const selected = minutes === value;
          return (
            <Pressable
              key={minutes}
              accessibilityRole="button"
              aria-selected={selected}
              onPress={() => {
                onChange(minutes);
                onDone();
              }}
              style={[styles.option, selected && styles.selected]}
            >
              <AppText variant="label" color={selected ? 'onPrimary' : 'text'}>{formatMinutes(minutes, hour24, language)}</AppText>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const useStyles = themedStyles((c) => ({
  wrap: { gap: space.md },
  list: { height: TOUCH * VISIBLE_ROWS, borderWidth: 1, borderColor: c.border, borderRadius: radius.md },
  option: { height: TOUCH, justifyContent: 'center', paddingHorizontal: space.lg },
  selected: { backgroundColor: c.primary },
}));
