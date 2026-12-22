import { useLocalSearchParams, useRouter } from 'expo-router';
import { Pencil, Trash2 } from 'lucide-react-native';
import { View } from 'react-native';

import { AppText } from '@/components/common/AppText';
import { IconButton } from '@/components/common/Button';
import { ModalFrame, useCloseScreen } from '@/components/common/ModalFrame';
import { EmptyState, LoadingState } from '@/components/common/States';
import { useCategories } from '@/features/categories/useCategories';
import { describeWhen } from '@/features/events/describe';
import { useEvent, useEventActions } from '@/features/events/useEvents';
import { usePreferences } from '@/features/settings/usePreferences';
import { useLanguage } from '@/i18n/LanguageProvider';
import { useToastStore } from '@/store/toastStore';
import { themedStyles, useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

export default function EventScreen() {
  const styles = useStyles();
  const { colors } = useTheme();
  const language = useLanguage();
  const { t } = language;
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const close = useCloseScreen();
  const { hour24, calendar } = usePreferences();
  const { data: event, isCurrent } = useEvent(id);
  const category = useCategories().find((c) => c.id === event?.categoryId);
  const { remove } = useEventActions();
  const showToast = useToastStore((s) => s.show);

  if (!event) return <ModalFrame title={t.event}>{isCurrent ? <EmptyState title={t.eventGone} /> : <LoadingState />}</ModalFrame>;

  return (
    <ModalFrame
      title={t.event}
      actions={
        <>
          <IconButton icon={Pencil} label={t.editEvent} onPress={() => router.replace({ pathname: '/event/[id]/edit', params: { id } })} />
          <IconButton
            icon={Trash2}
            label={t.deleteEvent}
            tone="danger"
            onPress={() => {
              close();
              remove(event).catch(() => showToast(t.deleteFailed));
            }}
          />
        </>
      }
    >
      <View style={styles.main}>
        <AppText variant="display" selectable>{event.title}</AppText>
        <View>
          {describeWhen(event, hour24, calendar, language).map((line) => <AppText key={line} variant="light" color="muted">{line}</AppText>)}
        </View>
      </View>
      {category && (
        <View style={styles.category}>
          <View style={[styles.dot, { backgroundColor: colors.category[category.color] }]} />
          <AppText variant="label">{category.name}</AppText>
        </View>
      )}
      {event.description !== '' && <AppText selectable style={styles.description}>{event.description}</AppText>}
    </ModalFrame>
  );
}

const useStyles = themedStyles((c) => ({
  main: { gap: space.sm },
  category: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  dot: { width: 10, height: 10, borderRadius: radius.pill },
  description: { borderTopWidth: 1, borderColor: c.border, paddingTop: space.xl },
}));
