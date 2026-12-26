import { useEffect, useEffectEvent, useState } from 'react';
import { Modal, View } from 'react-native';

import { useApp } from '@/features/app/AppProvider';
import { Directed, useLanguage } from '@/i18n/LanguageProvider';
import { followClose, leaveWindow, setOnClose } from '@/services/desktopWindow';
import { themedStyles } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

import { AppText } from './AppText';
import { Button } from './Button';
import { ThemedSwitch } from './ThemedSwitch';

/** The keys that work inside the question. The calendar behind it would act on others. */
const OWN_KEYS = ['Tab', 'Enter', ' '];

/** Asks whether closing the window ends the app on Windows, until an answer is to be remembered. */
export function CloseQuestion() {
  const styles = useStyles();
  const { t, isRTL } = useLanguage();
  const { settings, updateSettings } = useApp();
  const [isOpen, setOpen] = useState(false);
  const [isRemembered, setRemembered] = useState(false);
  const { onClose } = settings;

  useEffect(() => setOnClose(onClose, t.openApp, t.quit), [onClose, t]);
  useEffect(
    () =>
      followClose(() => {
        setRemembered(false);
        setOpen(true);
      }),
    [],
  );

  const onKey = useEffectEvent((event: KeyboardEvent) => {
    if (!isOpen || OWN_KEYS.includes(event.key)) return;
    event.stopImmediatePropagation();
    if (event.key === 'Escape') setOpen(false);
  });
  useEffect(() => {
    // Listens from the start, and so before any page that is opened later.
    const listen = (event: KeyboardEvent) => onKey(event);
    window.addEventListener('keydown', listen, true);
    return () => window.removeEventListener('keydown', listen, true);
  }, []);

  const answer = async (choice: 'stay' | 'quit') => {
    setOpen(false);
    // Kept before the app ends.
    if (isRemembered) await updateSettings({ onClose: choice });
    leaveWindow(choice === 'quit');
  };

  return (
    <Modal transparent visible={isOpen} onRequestClose={() => setOpen(false)}>
      <Directed isRTL={isRTL} style={styles.scrim}>
        <View role="alertdialog" aria-modal aria-label={t.closeTitle} style={styles.panel}>
          <AppText variant="heading" accessibilityRole="header">{t.closeTitle}</AppText>
          <AppText>{t.closeHelp}</AppText>
          <View style={styles.remember}>
            <AppText style={styles.grow}>{t.rememberChoice}</AppText>
            <ThemedSwitch label={t.rememberChoice} value={isRemembered} onChange={setRemembered} />
          </View>
          <View style={styles.buttons}>
            <Button label={t.keepRunning} onPress={() => answer('stay')} />
            <Button kind="outline" label={t.closeCompletely} onPress={() => answer('quit')} />
            <Button kind="plain" label={t.cancel} onPress={() => setOpen(false)} />
          </View>
        </View>
      </Directed>
    </Modal>
  );
}

const useStyles = themedStyles((c) => ({
  scrim: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: space.xl, backgroundColor: c.scrim },
  panel: { width: '100%', maxWidth: 480, gap: space.lg, padding: space.xl, borderRadius: radius.md, borderWidth: 1, borderColor: c.border, backgroundColor: c.background },
  remember: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  grow: { flex: 1 },
  buttons: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
}));
