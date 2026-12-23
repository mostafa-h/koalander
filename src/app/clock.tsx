import { Plus } from 'lucide-react-native';
import { useState } from 'react';
import { Platform, Text, View } from 'react-native';

import { Backdrop } from '@/components/clock/Backdrop';
import { BigClock, ClockDigits } from '@/components/clock/BigClock';
import { ColorField } from '@/components/clock/ColorField';
import { DayDial } from '@/components/clock/DayDial';
import { FontField } from '@/components/clock/FontField';
import { BackgroundField, SizeField } from '@/components/clock/LookFields';
import { Wallpaper } from '@/components/clock/Wallpaper';
import { AppText } from '@/components/common/AppText';
import { Button } from '@/components/common/Button';
import { ModalFrame } from '@/components/common/ModalFrame';
import { Segmented } from '@/components/common/Segmented';
import { ThemedSwitch } from '@/components/common/ThemedSwitch';
import { useApp } from '@/features/app/AppProvider';
import { CLOCK_SCALE, clockFace, dayFace, dayFontFamily, type ClockFace, type DayFace } from '@/features/clock/clockFace';
import { clockCard } from '@/features/clock/dayInk';
import { useLanguage } from '@/i18n/LanguageProvider';
import { addWidget, canAddWidgets, type WidgetKind } from '@/services/homeWidgets';
import { useToastStore } from '@/store/toastStore';
import { space } from '@/theme/tokens';
import { CLOCK_FONTS, DAY_FONTS } from '@/types/settings';

export default function ClockScreen() {
  const { t } = useLanguage();
  const [tab, setTab] = useState<WidgetKind>('clock');
  return (
    <ModalFrame title={t.clock}>
      <Segmented isTabs label={t.clock} options={[{ value: 'clock', label: t.clockTab }, { value: 'day', label: t.dateTab }]} value={tab} onChange={setTab} />
      {tab === 'clock' ? <ClockTab /> : <DayTab />}
    </ModalFrame>
  );
}

const CARD = { width: 236, height: 316 };

function ClockTab() {
  const { t, isRTL } = useLanguage();
  const { settings, updateSettings } = useApp();
  const { clockSurface, clockBackground, clockColor, clockDotColor } = settings;
  const faces: ClockFace[] = isRTL ? ['persian', ...CLOCK_FONTS] : [...CLOCK_FONTS];
  const face = clockFace(settings.clockFont, isRTL);
  return (
    <>
      <Wallpaper>
        <View style={[CARD, { alignItems: 'center', justifyContent: 'center' }]}>
          <Backdrop surface={clockSurface} color={clockCard(clockSurface, clockBackground, clockColor)} {...CARD} />
          <BigClock height={292 * CLOCK_SCALE[settings.clockSize]} font={face} color={clockColor} dotColor={clockDotColor} />
        </View>
      </Wallpaper>
      <AddButton kind="clock" />
      <FontField faces={faces} value={face} onChange={(font) => updateSettings({ clockFont: font === 'persian' ? null : font })} sample={(font, color, dotColor) => <ClockDigits digits="1025" font={font} height={72} color={color} dotColor={dotColor} />} />
      <SizeField value={settings.clockSize} onChange={(clockSize) => updateSettings({ clockSize })} />
      <ColorField label={t.digitColor} value={clockColor} onChange={(color) => updateSettings({ clockColor: color })} />
      <ColorField label={t.dotColor} value={clockDotColor} onChange={(color) => updateSettings({ clockDotColor: color })} />
      <BackgroundField surface={clockSurface} color={clockBackground} onSurface={(surface) => updateSettings({ clockSurface: surface })} onColor={(color) => updateSettings({ clockBackground: color })} />
    </>
  );
}

function DayTab() {
  const { t, isRTL, digits } = useLanguage();
  const { settings, updateSettings } = useApp();
  const faces: DayFace[] = isRTL ? ['persian', ...DAY_FONTS] : [...DAY_FONTS];
  return (
    <>
      <Wallpaper>
        <DayDial width={270} />
      </Wallpaper>
      <AppText variant="small" color="muted">{t.turnHelp}</AppText>
      <AddButton kind="day" />
      <FontField
        faces={faces}
        value={dayFace(settings.dayFont, isRTL)}
        onChange={(font) => updateSettings({ dayFont: font === 'persian' ? null : font })}
        sample={(font, color) => <Text allowFontScaling={false} style={{ fontFamily: dayFontFamily(font), fontSize: 38, lineHeight: 48, color, includeFontPadding: false }}>{digits('25')}</Text>}
      />
      <SizeField value={settings.daySize} onChange={(daySize) => updateSettings({ daySize })} />
      <ColorField allowsAuto label={t.textColor} value={settings.dayText} onChange={(dayText) => updateSettings({ dayText })} />
      <ColorField allowsAuto label={t.ringColor} value={settings.dayRing} onChange={(dayRing) => updateSettings({ dayRing })} />
      <BackgroundField surface={settings.daySurface} color={settings.dayBackground} onSurface={(daySurface) => updateSettings({ daySurface })} onColor={(dayBackground) => updateSettings({ dayBackground })} />
      {Platform.OS === 'android' && <SwitchRow label={t.swipes} help={t.swipesHelp} value={settings.daySwipes} onChange={(daySwipes) => updateSettings({ daySwipes })} />}
      {Platform.OS === 'android' && !settings.daySwipes && <SwitchRow label={t.toEdge} help={t.toEdgeHelp} value={settings.dayToEdge} onChange={(dayToEdge) => updateSettings({ dayToEdge })} />}
    </>
  );
}

/** Only where the app can offer a widget; elsewhere on Android it says how to add one. */
function AddButton({ kind }: { kind: WidgetKind }) {
  const { t } = useLanguage();
  const showToast = useToastStore((s) => s.show);
  return (
    <>
      {canAddWidgets() && <Button kind="outline" icon={Plus} label={kind === 'clock' ? t.addClock : t.addDay} onPress={() => addWidget(kind) || showToast(t.addWidgetHelp)} />}
      {Platform.OS === 'android' && <AppText variant="small" color="muted">{t.addWidgetHelp}</AppText>}
    </>
  );
}

function SwitchRow({ label, help, value, onChange }: { label: string; help: string; value: boolean; onChange: (value: boolean) => void }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
      <View style={{ flex: 1 }}>
        <AppText variant="label">{label}</AppText>
        <AppText variant="small" color="muted">{help}</AppText>
      </View>
      <ThemedSwitch label={label} value={value} onChange={onChange} />
    </View>
  );
}
