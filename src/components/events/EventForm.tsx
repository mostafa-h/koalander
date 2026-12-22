import { zodResolver } from '@hookform/resolvers/zod';
import { usePreventRemove } from 'expo-router';
import { useEffect, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { Platform, Pressable, Switch, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { useCategories } from '@/features/categories/useCategories';
import { eventFormSchema, moveStart, valuesToDraft, type EventFormValues, type FormProblem } from '@/features/events/eventForm';
import { useEventActions } from '@/features/events/useEvents';
import { usePreferences } from '@/features/settings/usePreferences';
import { useLanguage } from '@/i18n/LanguageProvider';
import { deviceTimeZone } from '@/services/deviceLocale';
import { useCalendarStore } from '@/store/calendarStore';
import { themedStyles, useTheme } from '@/theme/ThemeProvider';
import { radius, space, TOUCH, typography } from '@/theme/tokens';
import type { DayKey } from '@/types/event';
import { formatDay } from '@/utils/calendarSystem';
import { formatMinutes } from '@/utils/time';
import { useToday } from '@/utils/useToday';

import { AppText } from '../common/AppText';
import { Button } from '../common/Button';
import { ModalFrame, useCloseScreen } from '../common/ModalFrame';
import { TextField } from '../common/TextField';
import { CategoryPicker } from './CategoryPicker';
import { DayPicker } from './DayPicker';
import { TimePicker } from './TimePicker';

interface Props {
  /** Null for a new event. */
  eventId: string | null;
  initialValues: EventFormValues;
}

type Picker = 'startDay' | 'startMinutes' | 'endDay' | 'endMinutes';

export function EventForm({ eventId, initialValues }: Props) {
  const styles = useStyles();
  const { colors } = useTheme();
  const language = useLanguage();
  const { t } = language;
  const { hour24, weekStart, calendar } = usePreferences();
  const today = useToday();
  const categories = useCategories();
  const { save } = useEventActions();
  const close = useCloseScreen();
  const selectDay = useCalendarStore((s) => s.select);
  const [openPicker, setOpenPicker] = useState<Picker | null>(null);
  const [saveFailed, setSaveFailed] = useState(false);
  const { control, handleSubmit, setValue, getValues, formState } = useForm<EventFormValues>({ resolver: zodResolver(eventFormSchema), defaultValues: initialValues });
  const [isAllDay, startDay, startMinutes, endDay, endMinutes] = useWatch({ control, name: ['isAllDay', 'startDay', 'startMinutes', 'endDay', 'endMinutes'] });

  const [leaving, setLeaving] = useState(false);
  const [askDiscard, setAskDiscard] = useState(false);

  // Closing with unsaved changes asks first, whether by button, backdrop, Escape or the system back gesture.
  usePreventRemove(formState.isDirty && !leaving, () => setAskDiscard(true));
  useEffect(() => {
    if (leaving) close();
    // Runs once, after the guard above has been lifted.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [leaving]);

  const revalidate = { shouldValidate: formState.isSubmitted, shouldDirty: true };
  const changeStart = (day: DayKey, minutes: number) => {
    const span = moveStart(getValues(), day, minutes);
    setValue('startDay', span.startDay, { shouldDirty: true });
    setValue('startMinutes', span.startMinutes, { shouldDirty: true });
    setValue('endMinutes', span.endMinutes, { shouldDirty: true });
    setValue('endDay', span.endDay, revalidate);
  };

  const submit = handleSubmit(async (values) => {
    setSaveFailed(false);
    try {
      await save(eventId, valuesToDraft(values, deviceTimeZone()));
    } catch {
      setSaveFailed(true);
      return;
    }
    selectDay(values.startDay);
    setLeaving(true);
  });

  const toggle = (picker: Picker) => setOpenPicker((open) => (open === picker ? null : picker));
  const pickerFor = (dayField: 'startDay' | 'endDay', timeField: 'startMinutes' | 'endMinutes') => {
    const isStart = dayField === 'startDay';
    if (openPicker === dayField) {
      return (
        <Animated.View entering={FadeIn.duration(150)} style={styles.picker}>
          <DayPicker
            value={isStart ? startDay : endDay}
            weekStart={weekStart}
            calendar={calendar}
            onChange={(day) => {
              if (isStart) changeStart(day, startMinutes);
              else setValue('endDay', day, revalidate);
              setOpenPicker(null);
            }}
          />
        </Animated.View>
      );
    }
    if (openPicker === timeField && !isAllDay) {
      return (
        <Animated.View entering={FadeIn.duration(150)} style={styles.picker}>
          <TimePicker
            value={isStart ? startMinutes : endMinutes}
            hour24={hour24}
            onDone={() => setOpenPicker(null)}
            onChange={(minutes) => {
              if (isStart) changeStart(startDay, minutes);
              else {
                setValue('endMinutes', minutes, { shouldDirty: true });
                setValue('endDay', getValues('endDay'), revalidate);
              }
            }}
          />
        </Animated.View>
      );
    }
    return null;
  };

  const moment = (isStart: boolean, day: DayKey, minutes: number) => {
    const dayField = isStart ? 'startDay' : 'endDay';
    const timeField = isStart ? 'startMinutes' : 'endMinutes';
    return (
    <View>
      <View style={styles.moment}>
        <AppText color="muted" style={styles.momentLabel}>{isStart ? t.starts : t.ends}</AppText>
        <PickerButton text={formatDay(day, calendar, language, { weekday: 'short', month: 'short', year: calendar.partsOf(day).year !== calendar.partsOf(today).year })} label={isStart ? t.startDate : t.endDate} active={openPicker === dayField} onPress={() => toggle(dayField)} />
        {!isAllDay && <PickerButton text={formatMinutes(minutes, hour24, language)} label={isStart ? t.startTime : t.endTime} active={openPicker === timeField} onPress={() => toggle(timeField)} />}
      </View>
      {pickerFor(dayField, timeField)}
    </View>
    );
  };
  const problem = (key: string | undefined) => (key === undefined ? undefined : t.problems[key as FormProblem]);

  return (
    <ModalFrame
      title={eventId ? t.editEvent : t.newEvent}
      actions={<Button label={t.save} busy={formState.isSubmitting} onPress={() => void submit()} />}
      banner={askDiscard && (
        <View style={styles.discard} role="alert">
          <AppText style={styles.grow}>{t.discardQuestion}</AppText>
          <Button kind="plain" label={t.keepEditing} onPress={() => setAskDiscard(false)} />
          <Button kind="danger" label={t.discard} onPress={() => setLeaving(true)} />
        </View>
      )}
    >
      <Controller
        control={control}
        name="title"
        render={({ field, fieldState }) => (
          <TextField label={t.title} hideLabel placeholder={t.titleHint} autoFocus={!eventId} value={field.value} onChangeText={field.onChange} onBlur={field.onBlur} ref={field.ref} error={problem(fieldState.error?.message)} returnKeyType="done" onSubmitEditing={() => void submit()} maxLength={201} style={styles.title} />
        )}
      />
      <View style={styles.card}>
        <View style={styles.moment}>
          <AppText style={styles.grow}>{t.allDay}</AppText>
          <Switch
            accessibilityLabel={t.allDay}
            value={isAllDay}
            onValueChange={(value) => {
              setValue('isAllDay', value, { shouldDirty: true });
              setValue('endDay', getValues('endDay'), revalidate);
              setOpenPicker(null);
            }}
            trackColor={{ false: colors.secondary, true: colors.accent }}
            thumbColor={colors.surface}
            {...(Platform.OS === 'web' ? { activeThumbColor: colors.surface } : null)}
          />
        </View>
        <View style={styles.line} />
        {moment(true, startDay, startMinutes)}
        <View style={styles.line} />
        {moment(false, endDay, endMinutes)}
      </View>
      {formState.errors.endDay?.message !== undefined && <AppText variant="small" color="danger" accessibilityLiveRegion="polite">{problem(formState.errors.endDay.message)}</AppText>}
      <Controller control={control} name="categoryId" render={({ field }) => <CategoryPicker categories={categories} value={field.value} onChange={field.onChange} />} />
      <Controller
        control={control}
        name="description"
        render={({ field, fieldState }) => <TextField label={t.description} multiline placeholder={t.descriptionHint} value={field.value} onChangeText={field.onChange} onBlur={field.onBlur} error={problem(fieldState.error?.message)} />}
      />
      {saveFailed && <AppText variant="small" color="danger" accessibilityLiveRegion="polite">{t.saveFailed}</AppText>}
    </ModalFrame>
  );
}

function PickerButton({ text, label, active, onPress }: { text: string; label: string; active: boolean; onPress: () => void }) {
  const styles = useStyles();
  const { listSeparator } = useLanguage();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${label}${listSeparator}${text}`} aria-expanded={active} onPress={onPress} style={[styles.pickerButton, active && styles.pickerActive]}>
      <AppText variant="label" >{text}</AppText>
    </Pressable>
  );
}

const useStyles = themedStyles((c) => ({
  discard: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', paddingEnd: space.sm, paddingVertical: space.xs, paddingStart: space.xl, borderBottomWidth: 1, borderColor: c.danger, backgroundColor: c.surface },
  title: { fontFamily: typography.title.fontFamily, fontSize: 22, minHeight: 56, borderWidth: 0, borderBottomWidth: 1, borderRadius: 0, backgroundColor: 'transparent', paddingHorizontal: 0 },
  card: { borderWidth: 1, borderColor: c.border, borderRadius: radius.md, backgroundColor: c.surface, paddingHorizontal: space.md },
  moment: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', alignContent: 'center', justifyContent: 'flex-end', minHeight: 56, gap: space.xs },
  momentLabel: { flexGrow: 1, minWidth: 56 },
  grow: { flex: 1 },
  line: { height: 1, backgroundColor: c.border },
  picker: { paddingBottom: space.lg, paddingTop: space.xs },
  pickerButton: { minHeight: TOUCH, justifyContent: 'center', paddingHorizontal: space.sm, borderRadius: radius.pill, borderWidth: 1, borderColor: 'transparent' },
  pickerActive: { borderColor: c.primary },
}));
