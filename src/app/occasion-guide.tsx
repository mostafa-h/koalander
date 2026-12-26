import { Download } from 'lucide-react-native';
import { useState, type ReactNode } from 'react';
import { Platform, Text, View } from 'react-native';

import { AppText } from '@/components/common/AppText';
import { Button } from '@/components/common/Button';
import { ModalFrame } from '@/components/common/ModalFrame';
import { Directed, useLanguage } from '@/i18n/LanguageProvider';
import { saveTextFile } from '@/services/backupFiles';
import { useToastStore } from '@/store/toastStore';
import { themedStyles } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

import example from '../../docs/occasions-example.json';

const EXAMPLE = JSON.stringify(example, null, 2);

/** How to write a file of occasions. The full format, for developers, is in docs/occasions-format.md. */
export default function OccasionGuideScreen() {
  const styles = useStyles();
  const { t, digits } = useLanguage();
  const { fileGuide: words } = t;
  const showToast = useToastStore((s) => s.show);
  const [isSaving, setSaving] = useState(false);

  const save = async () => {
    setSaving(true);
    try {
      await saveTextFile('koalander-occasions.json', EXAMPLE, words.save);
    } catch {
      showToast(t.backupFailed);
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalFrame title={words.title}>
      <AppText>{words.intro}</AppText>
      <Part title={words.stepsTitle}>
        {words.steps.map((step, i) => (
          <View key={step} style={styles.step}>
            <AppText variant="label" style={styles.number}>{digits(i + 1)}</AppText>
            <AppText style={styles.grow}>{step}</AppText>
          </View>
        ))}
      </Part>
      <Part title={words.exampleTitle}>
        <Code block>{EXAMPLE}</Code>
        <Button kind="outline" icon={Download} label={words.save} busy={isSaving} onPress={save} />
      </Part>
      <Part title={words.listTitle}>
        <Row code='"format"' tag={words.needed}>{words.format}</Row>
        <Row code='"version"' tag={words.needed}>{words.version}</Row>
        <Row code='"name"' tag={words.needed}>{words.listName}</Row>
        <Row code='"calendar"' tag={words.optional}>{words.calendar}</Row>
        <Row code='"occasions"' tag={words.needed}>{words.occasions}</Row>
      </Part>
      <Part title={words.occasionTitle}>
        <Row code='"name"' tag={words.needed}>{words.name}</Row>
        <Row code='"date"' tag={words.needed}>{words.date}</Row>
        <Row code='"calendar"' tag={words.optional}>{words.ownCalendar}</Row>
        <Row code='"holiday"' tag={words.optional}>{words.holiday}</Row>
      </Part>
      <Part title={words.datesTitle}>
        <Row code='"05-14"'>{words.yearly}</Row>
        <Row code='"2027-04-20"'>{words.once}</Row>
        <Row code='{ "en": "…", "fa": "…" }'>{words.languages}</Row>
      </Part>
      <Part title={words.helpTitle}>
        {words.help.map((line) => (
          <View key={line} style={styles.step}>
            <AppText aria-hidden color="muted">•</AppText>
            <AppText style={styles.grow}>{line}</AppText>
          </View>
        ))}
      </Part>
    </ModalFrame>
  );
}

function Part({ title, children }: { title: string; children: ReactNode }) {
  const styles = useStyles();
  return (
    <View style={styles.part}>
      <AppText variant="heading" accessibilityRole="header">{title}</AppText>
      {children}
    </View>
  );
}

function Row({ code, tag, children }: { code: string; tag?: string; children: string }) {
  const styles = useStyles();
  return (
    <View style={styles.row}>
      <View style={styles.head}>
        <Code>{code}</Code>
        {tag !== undefined && <AppText variant="small" color="muted">{tag}</AppText>}
      </View>
      <AppText>{children}</AppText>
    </View>
  );
}

/** Written from left to right in every language, and can be selected and copied. */
function Code({ block = false, children }: { block?: boolean; children: string }) {
  const styles = useStyles();
  return (
    <Directed isRTL={false} style={block ? styles.block : styles.word}>
      <Text selectable maxFontSizeMultiplier={1.6} style={styles.code}>{children}</Text>
    </Directed>
  );
}

const useStyles = themedStyles((c) => ({
  part: { gap: space.md },
  step: { flexDirection: 'row', gap: space.md },
  number: { minWidth: 16, textAlign: 'center' },
  grow: { flex: 1 },
  row: { gap: space.xs, paddingBottom: space.md, borderBottomWidth: 1, borderColor: c.border },
  head: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space.sm },
  word: { paddingHorizontal: space.sm, paddingVertical: 2, borderRadius: radius.sm, backgroundColor: c.surface },
  block: { padding: space.lg, borderRadius: radius.md, borderWidth: 1, borderColor: c.border, backgroundColor: c.surface },
  code: { fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace', fontSize: 13, lineHeight: 20, textAlign: 'left', writingDirection: 'ltr', color: c.text },
}));
