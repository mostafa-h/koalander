import { Plus } from 'lucide-react-native';
import { Platform, View } from 'react-native';

import { BigClock } from '@/components/clock/BigClock';
import { ColorField } from '@/components/clock/ColorField';
import { DayDial } from '@/components/clock/DayDial';
import { FontField } from '@/components/clock/FontField';
import { AppText } from '@/components/common/AppText';
import { Button } from '@/components/common/Button';
import { ModalFrame } from '@/components/common/ModalFrame';
import { Segmented } from '@/components/common/Segmented';
import { ThemedSwitch } from '@/components/common/ThemedSwitch';
import { useApp } from '@/features/app/AppProvider';
import { clockFace } from '@/features/clock/clockFace';
import { useLanguage } from '@/i18n/LanguageProvider';
import { addWidget, canAddWidgets, type WidgetKind } from '@/services/homeWidgets';
import { useToastStore } from '@/store/toastStore';
import { themedStyles } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';
import type { DaySurface } from '@/types/settings';

export default function ClockScreen() {
  const styles = useStyles();
  const { t, isRTL } = useLanguage();
  const { settings, updateSettings } = useApp();
  const showToast = useToastStore((s) => s.show);
  const surfaces: { value: DaySurface; label: string }[] = [{ value: 'solid', label: t.solid }, { value: 'glass', label: t.glass }, { value: 'clear', label: t.transparent }];
  const canAdd = canAddWidgets();
  const add = (kind: WidgetKind) => canAdd && (
    <Button kind="outline" icon={Plus} label={kind === 'clock' ? t.addClock : t.addDay} onPress={() => addWidget(kind) || showToast(t.addWidgetHelp)} />
  );
  return (
    <ModalFrame title={t.clock}>
      {Platform.OS === 'android' && <AppText variant="small" color="muted">{t.addWidgetHelp}</AppText>}
      <View style={styles.stage}>
        <BigClock height={300} font={clockFace(settings.clockFont, isRTL)} color={settings.clockColor} dotColor={settings.clockDotColor} />
      </View>
      <FontField value={settings.clockFont} onChange={(clockFont) => updateSettings({ clockFont })} />
      <ColorField label={t.digitColor} value={settings.clockColor} onChange={(clockColor) => updateSettings({ clockColor })} />
      <ColorField label={t.dotColor} value={settings.clockDotColor} onChange={(clockDotColor) => updateSettings({ clockDotColor })} />
      {add('clock')}
      <View style={[styles.stage, styles.second]}>
        <DayDial width={270} />
      </View>
      <View style={styles.field}>
        <AppText variant="label">{t.background}</AppText>
        <Segmented label={t.background} options={surfaces} value={settings.daySurface} onChange={(daySurface) => updateSettings({ daySurface })} />
      </View>
      {settings.daySurface !== 'clear' && <ColorField allowsAuto label={t.backgroundColor} value={settings.dayBackground} onChange={(dayBackground) => updateSettings({ dayBackground })} />}
      <ColorField allowsAuto label={t.textColor} value={settings.dayText} onChange={(dayText) => updateSettings({ dayText })} />
      <ColorField allowsAuto label={t.ringColor} value={settings.dayRing} onChange={(dayRing) => updateSettings({ dayRing })} />
      {Platform.OS === 'android' && (
        <View style={styles.row}>
          <View style={styles.grow}>
            <AppText variant="label">{t.toEdge}</AppText>
            <AppText variant="small" color="muted">{t.toEdgeHelp}</AppText>
          </View>
          <ThemedSwitch label={t.toEdge} value={settings.dayToEdge} onChange={(dayToEdge) => updateSettings({ dayToEdge })} />
        </View>
      )}
      {add('day')}
    </ModalFrame>
  );
}

const useStyles = themedStyles(() => ({
  // Stands in for a wallpaper, so light colors can be judged too.
  stage: { alignItems: 'center', padding: space.xl, borderRadius: 24, backgroundColor: '#5B6E92' },
  second: { marginTop: space.xl },
  field: { gap: space.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  grow: { flex: 1 },
}));
