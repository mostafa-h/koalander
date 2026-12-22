import { Plus } from 'lucide-react-native';
import { Platform, View } from 'react-native';

import { BigClock } from '@/components/clock/BigClock';
import { ColorField } from '@/components/clock/ColorField';
import { DayDial } from '@/components/clock/DayDial';
import { AppText } from '@/components/common/AppText';
import { Button } from '@/components/common/Button';
import { ModalFrame } from '@/components/common/ModalFrame';
import { useApp } from '@/features/app/AppProvider';
import { useStrings } from '@/i18n/LanguageProvider';
import { addWidget, canAddWidgets, type WidgetKind } from '@/services/homeWidgets';
import { useToastStore } from '@/store/toastStore';
import { themedStyles } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';

export default function ClockScreen() {
  const styles = useStyles();
  const t = useStrings();
  const { settings, updateSettings } = useApp();
  const showToast = useToastStore((s) => s.show);
  const canAdd = canAddWidgets();
  const add = (kind: WidgetKind) => canAdd && (
    <Button kind="outline" icon={Plus} label={kind === 'clock' ? t.addClock : t.addDay} onPress={() => addWidget(kind) || showToast(t.addWidgetHelp)} />
  );
  return (
    <ModalFrame title={t.clock}>
      {Platform.OS === 'android' && <AppText variant="small" color="muted">{t.addWidgetHelp}</AppText>}
      <View style={styles.stage}>
        <BigClock height={300} color={settings.clockColor} dotColor={settings.clockDotColor} />
      </View>
      <ColorField label={t.digitColor} value={settings.clockColor} onChange={(clockColor) => updateSettings({ clockColor })} />
      <ColorField label={t.dotColor} value={settings.clockDotColor} onChange={(clockDotColor) => updateSettings({ clockDotColor })} />
      {add('clock')}
      <View style={styles.dial}>
        <DayDial width={300} />
      </View>
      {add('day')}
    </ModalFrame>
  );
}

const useStyles = themedStyles(() => ({
  // Stands in for a wallpaper, so light colors can be judged too.
  stage: { alignItems: 'center', padding: space.xl, borderRadius: 24, backgroundColor: '#5B6E92' },
  dial: { alignItems: 'center', marginTop: space.xl },
}));
