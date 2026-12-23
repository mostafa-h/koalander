import { Plus } from 'lucide-react-native';
import { useState } from 'react';
import { Platform, Text, View } from 'react-native';

import { Backdrop } from '@/components/clock/Backdrop';
import { BigClock, ClockDigits } from '@/components/clock/BigClock';
import { ColorField } from '@/components/common/ColorField';
import { DayDial } from '@/components/clock/DayDial';
import { DayFaceView } from '@/components/clock/DayFaces';
import { FontField } from '@/components/clock/FontField';
import { BackgroundField, SizeField } from '@/components/clock/LookFields';
import { TileField } from '@/components/common/TileField';
import { TimeFace } from '@/components/clock/TimeFace';
import { Wallpaper } from '@/components/clock/Wallpaper';
import { AppText } from '@/components/common/AppText';
import { Button } from '@/components/common/Button';
import { ModalFrame } from '@/components/common/ModalFrame';
import { Segmented } from '@/components/common/Segmented';
import { ThemedSwitch } from '@/components/common/ThemedSwitch';
import { useApp } from '@/features/app/AppProvider';
import { canSwipe, CLOCK_RATIO, CLOCK_SCALE, clockFace, DAY_FIT, dayFace, dayFontFamily, type ClockFace, type DayFace } from '@/features/clock/clockFace';
import { clockCard, dayCard, dayInk } from '@/features/clock/dayInk';
import { useWidgetPlans } from '@/features/clock/useWidgetPlans';
import { stillAhead, type WidgetPlan } from '@/features/clock/widgetPlans';
import { useLanguage } from '@/i18n/LanguageProvider';
import { addWidget, canAddWidgets, type WidgetKind } from '@/services/homeWidgets';
import { useToastStore } from '@/store/toastStore';
import { accentOnCard } from '@/theme/palettes';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';
import type { DayKey } from '@/types/event';
import { CLOCK_FONTS, CLOCK_STYLES, DAY_FONTS, DAY_STYLES } from '@/types/settings';
import { useMinute } from '@/utils/useMinute';
import { useToday } from '@/utils/useToday';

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

const RIM = 12;

function ClockTab() {
  const { t, isRTL } = useLanguage();
  const { settings, updateSettings } = useApp();
  const { clockSurface, clockBackground, clockColor, clockDotColor, clockStyle } = settings;
  const faces: ClockFace[] = isRTL ? ['persian', ...CLOCK_FONTS] : [...CLOCK_FONTS];
  const face = clockFace(settings.clockFont, isRTL);
  const ratio = CLOCK_RATIO[clockStyle];
  const tall = Math.min(292, 246 / ratio);
  const card = { width: Math.max(236, tall * ratio + 2 * RIM), height: tall + 2 * RIM };
  return (
    <>
      <Wallpaper>
        <View style={[card, { alignItems: 'center', justifyContent: 'center' }]}>
          <Backdrop surface={clockSurface} color={clockCard(clockSurface, clockBackground, clockColor)} {...card} />
          <BigClock style={clockStyle} height={tall * CLOCK_SCALE[settings.clockSize]} font={face} color={clockColor} dotColor={clockDotColor} />
        </View>
      </Wallpaper>
      <AddButton kind="clock" />
      <TileField
        label={t.style}
        options={CLOCK_STYLES.map((value) => ({ value, label: t.clockStyles[value] }))}
        value={clockStyle}
        onChange={(style) => updateSettings({ clockStyle: style })}
        sample={(style, color, dotColor) => {
          const look = { digits: '1025', font: face, height: Math.min(80, 88 / CLOCK_RATIO[style]), color, dotColor };
          return style === 'stacked' ? <ClockDigits {...look} /> : <TimeFace style={style} {...look} />;
        }}
      />
      {/* Hands have no digits. */}
      {clockStyle !== 'hands' && <FontField faces={faces} value={face} onChange={(font) => updateSettings({ clockFont: font === 'persian' ? null : font })} sample={(font, color, dotColor) => <ClockDigits digits="1025" font={font} height={72} color={color} dotColor={dotColor} />} />}
      <SizeField value={settings.clockSize} onChange={(clockSize) => updateSettings({ clockSize })} />
      <ColorField label={clockStyle === 'hands' ? t.textColor : t.digitColor} value={clockColor} onChange={(color) => updateSettings({ clockColor: color })} />
      <ColorField label={clockStyle === 'stacked' ? t.dotColor : t.secondColor} value={clockDotColor} onChange={(color) => updateSettings({ clockDotColor: color })} />
      <BackgroundField surface={clockSurface} color={clockBackground} onSurface={(surface) => updateSettings({ clockSurface: surface })} onColor={(color) => updateSettings({ clockBackground: color })} />
    </>
  );
}

const DAY_CARD = { width: 270, height: 290 };
const nothing = () => false;
/** Stands for a list, too small to be read. */
const SAMPLE: WidgetPlan[] = ['●●●●●', '●●●'].map((title, i) => ({ title, isOccasion: i === 0, time: '', hour: '9', minute: '30', half: '', ends: null }));

function DayTab() {
  const { t, isRTL, digits } = useLanguage();
  const { settings, updateSettings } = useApp();
  const { isDark, colors } = useTheme();
  const { dayStyle, daySurface, dayBackground, dayText } = settings;
  const faces: DayFace[] = isRTL ? ['persian', ...DAY_FONTS] : [...DAY_FONTS];
  const today = useToday();
  const now = useMinute();
  const plans = useWidgetPlans() ?? {};
  const plansOn = (day: DayKey) => (day === today ? stillAhead(plans[day] ?? [], now) : (plans[day] ?? []));
  const isDial = dayStyle === 'dial';
  const card = dayCard(daySurface, dayBackground, dayText) ?? (isDark ? '#1F1F1E' : '#F0F0F0');
  const fit = DAY_FIT[settings.daySize];
  return (
    <>
      <Wallpaper>
        {isDial ? (
          <DayDial width={270} plansOn={plansOn} />
        ) : (
          <View accessible accessibilityRole="image" accessibilityLabel={t.dayStyles[dayStyle]} style={[DAY_CARD, { alignItems: 'center', justifyContent: 'center' }]}>
            <Backdrop surface={daySurface} color={card} {...DAY_CARD} />
            <DayFaceView
              style={dayStyle}
              day={today}
              width={(DAY_CARD.width - 2 * RIM) * (dayStyle === 'agenda' ? 1 : fit)}
              height={(DAY_CARD.height - 2 * RIM) * (dayStyle === 'agenda' ? 1 : fit)}
              zoom={dayStyle === 'agenda' ? fit : 1}
              font={settings.dayFont}
              plans={plansOn(today)}
              hasPlans={(day) => (plans[day] ?? []).length > 0}
              ink={dayInk(daySurface, dayBackground, dayText) ?? (isDark ? '#F0EEEA' : '#2B2B2B')}
              accent={settings.dayRing ?? accentOnCard(colors.accent)}
              behind={daySurface === 'clear' || daySurface === 'glass' ? '#33415C' : card}
            />
          </View>
        )}
      </Wallpaper>
      {isDial && <AppText variant="small" color="muted">{t.turnHelp}</AppText>}
      <AddButton kind="day" />
      <TileField
        label={t.style}
        options={DAY_STYLES.map((value) => ({ value, label: t.dayStyles[value] }))}
        value={dayStyle}
        onChange={(style) => updateSettings({ dayStyle: style })}
        sample={(style, ink, accent) => <DayFaceView style={style} day={today} width={86} height={78} zoom={1} font={settings.dayFont} plans={style === 'agenda' ? SAMPLE : []} hasPlans={nothing} ink={ink} accent={accent} behind={colors.background} />}
      />
      {dayStyle === 'agenda' ? (
        <AppText variant="small" color="muted">{t.agendaHelp}</AppText>
      ) : (
        dayStyle !== 'year' && <SwitchRow label={t.showPlans} help={dayStyle === 'month' ? t.showDotsHelp : t.showPlansHelp} value={settings.dayPlans} onChange={(dayPlans) => updateSettings({ dayPlans })} />
      )}
      {dayStyle !== 'month' && (
        <FontField
          faces={faces}
          value={dayFace(settings.dayFont, isRTL)}
          onChange={(font) => updateSettings({ dayFont: font === 'persian' ? null : font })}
          sample={(font, color) => <Text allowFontScaling={false} style={{ fontFamily: dayFontFamily(font), fontSize: 38, lineHeight: 48, color, includeFontPadding: false }}>{digits('25')}</Text>}
        />
      )}
      <SizeField value={settings.daySize} onChange={(daySize) => updateSettings({ daySize })} />
      <ColorField allowsAuto label={t.textColor} value={settings.dayText} onChange={(dayText) => updateSettings({ dayText })} />
      <ColorField allowsAuto label={isDial ? t.ringColor : t.secondColor} value={settings.dayRing} onChange={(dayRing) => updateSettings({ dayRing })} />
      <BackgroundField surface={settings.daySurface} color={settings.dayBackground} onSurface={(daySurface) => updateSettings({ daySurface })} onColor={(dayBackground) => updateSettings({ dayBackground })} />
      {Platform.OS === 'android' && canSwipe(dayStyle) && <SwitchRow label={t.swipes} help={isDial ? t.swipesHelp : t.swipeCardsHelp} value={settings.daySwipes} onChange={(daySwipes) => updateSettings({ daySwipes })} />}
      {Platform.OS === 'android' && isDial && !settings.daySwipes && <SwitchRow label={t.toEdge} help={t.toEdgeHelp} value={settings.dayToEdge} onChange={(dayToEdge) => updateSettings({ dayToEdge })} />}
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
