import { Pencil, Plus, Trash2 } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { AppText } from '@/components/common/AppText';
import { Button, IconButton } from '@/components/common/Button';
import { ModalFrame } from '@/components/common/ModalFrame';
import { EmptyState } from '@/components/common/States';
import { TextField } from '@/components/common/TextField';
import { useCategories, useCategoryActions } from '@/features/categories/useCategories';
import { useStrings } from '@/i18n/LanguageProvider';
import { useToastStore } from '@/store/toastStore';
import { themedStyles, useTheme } from '@/theme/ThemeProvider';
import { lightPalette, radius, space, TOUCH } from '@/theme/tokens';
import type { Category, CategoryColor, CategoryDraft } from '@/types/event';

const COLORS = Object.keys(lightPalette.category) as CategoryColor[];

type Open = { id: string | null; mode: 'edit' | 'delete' } | null;

export default function CategoriesScreen() {
  const styles = useStyles();
  const { colors } = useTheme();
  const t = useStrings();
  const categories = useCategories();
  const { save, remove } = useCategoryActions();
  const showToast = useToastStore((s) => s.show);
  const [open, setOpen] = useState<Open>(null);
  const unused = COLORS.find((color) => !categories.some((c) => c.color === color)) ?? 'moss';

  const finish = (work: Promise<void>) => work.then(() => setOpen(null), () => showToast(t.categoryFailed));

  const row = (category: Category) => {
    if (open?.id === category.id && open.mode === 'edit') {
      return <Editor key={category.id} initial={category} onCancel={() => setOpen(null)} onSave={(draft) => finish(save(category.id, draft))} />;
    }
    if (open?.id === category.id) {
      return (
        <View key={category.id} style={styles.editor}>
          <AppText>{t.removeQuestion(category.name)}</AppText>
          <View style={styles.buttons}>
            <Button kind="plain" label={t.keep} onPress={() => setOpen(null)} />
            <Button kind="danger" label={t.delete} onPress={() => finish(remove(category.id))} />
          </View>
        </View>
      );
    }
    return (
      <View key={category.id} style={styles.row}>
        <View style={[styles.dot, { backgroundColor: colors.category[category.color] }]} />
        <AppText style={styles.grow}>{category.name}</AppText>
        <IconButton icon={Pencil} label={t.edit(category.name)} tone="muted" onPress={() => setOpen({ id: category.id, mode: 'edit' })} />
        <IconButton icon={Trash2} label={t.remove(category.name)} tone="muted" onPress={() => setOpen({ id: category.id, mode: 'delete' })} />
      </View>
    );
  };

  return (
    <ModalFrame title={t.categories}>
      <View>
        {categories.length === 0 && open === null && <EmptyState title={t.noCategories} message={t.noCategoriesHelp} />}
        {categories.map(row)}
      </View>
      {open?.id === null ? (
        <Editor initial={{ name: '', color: unused }} onCancel={() => setOpen(null)} onSave={(draft) => finish(save(null, draft))} />
      ) : (
        <Button kind="outline" icon={Plus} label={t.newCategory} onPress={() => setOpen({ id: null, mode: 'edit' })} />
      )}
    </ModalFrame>
  );
}

function Editor({ initial, onSave, onCancel }: { initial: CategoryDraft; onSave: (draft: CategoryDraft) => void; onCancel: () => void }) {
  const styles = useStyles();
  const { colors } = useTheme();
  const t = useStrings();
  const [name, setName] = useState(initial.name);
  const [color, setColor] = useState(initial.color);
  const trimmed = name.trim();
  const submit = () => trimmed !== '' && onSave({ name: trimmed, color });
  return (
    <View style={styles.editor}>
      <TextField label={t.name} value={name} onChangeText={setName} maxLength={40} autoFocus onSubmitEditing={submit} />
      <View style={styles.swatches} accessibilityRole="radiogroup" accessibilityLabel={t.color}>
        {COLORS.map((option) => (
          <Pressable key={option} accessibilityRole="radio" accessibilityLabel={t.colors[option]} aria-checked={option === color} onPress={() => setColor(option)} style={[styles.swatch, option === color && { borderColor: colors.category[option] }]}>
            <View style={[styles.fill, { backgroundColor: colors.category[option] }]} />
          </Pressable>
        ))}
      </View>
      <View style={styles.buttons}>
        <Button kind="plain" label={t.cancel} onPress={onCancel} />
        <Button label={t.save} disabled={trimmed === ''} onPress={submit} />
      </View>
    </View>
  );
}

const useStyles = themedStyles((c) => ({
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 56, borderBottomWidth: 1, borderColor: c.border },
  dot: { width: 12, height: 12, borderRadius: radius.pill, marginEnd: space.md },
  grow: { flex: 1 },
  editor: { gap: space.lg, padding: space.lg, marginVertical: space.sm, borderWidth: 1, borderColor: c.border, borderRadius: radius.md, backgroundColor: c.surface },
  swatches: { flexDirection: 'row', flexWrap: 'wrap' },
  swatch: { width: TOUCH, height: TOUCH, borderRadius: radius.pill, borderWidth: 2, borderColor: 'transparent', alignItems: 'center', justifyContent: 'center' },
  fill: { width: 26, height: 26, borderRadius: radius.pill },
  buttons: { flexDirection: 'row', justifyContent: 'flex-end', gap: space.sm },
}));
