import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Platform, Text, View } from 'react-native';

import { ClockDigits } from '@/components/clock/ClockDigits';
import { DayFaceView } from '@/components/clock/DayFaces';
import { FontField } from '@/components/clock/FontField';
import { BackgroundField, SizeField } from '@/components/clock/LookFields';
import { TimeFace } from '@/components/clock/TimeFace';
import { AppText } from '@/components/common/AppText';
import { ColorField } from '@/components/common/ColorField';
import { ModalFrame } from '@/components/common/ModalFrame';
import { Segmented } from '@/components/common/Segmented';
import { ThemedSwitch } from '@/components/common/ThemedSwitch';
import { TileField } from '@/components/common/TileField';
import { useApp } from '@/features/app/AppProvider';
import { CLOCK_RATIO, clockFace, dayFace, dayFontFamily, hasPages, type ClockFace, type DayFace } from '@/features/clock/clockFace';
import { resolveLanguage, Speaking, useLanguage } from '@/i18n/LanguageProvider';
import { hasDesktop, isOnDesktop, showOnDesktop, type DesktopWidget } from '@/services/desktopWidgets';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';
import { CLOCK_FONTS, CLOCK_STYLES, DAY_FONTS, DAY_STYLES, type CalendarId, type LanguageId } from '@/types/settings';
import { useToday } from '@/utils/useToday';

/** The look of the home screen widgets. Each widget opens this at its own tab (see Widgets.kt), so the address says which. */
export default function ClockScreen() {
  const { t } = useLanguage();
  const router = useRouter();
  const tab = useLocalSearchParams<{ tab?: string }>().tab === 'day' ? 'day' : 'clock';
  return (
    <ModalFrame title={t.clock}>
      <Segmented isTabs label={t.clock} options={[{ value: 'clock', label: t.clockTab }, { value: 'day', label: t.dateTab }]} value={tab} onChange={(next) => router.setParams({ tab: next })} />
      {tab === 'clock' ? <ClockTab /> : <DayTab />}
      {Platform.OS === 'android' && <AppText variant="small" color="muted">{t.addWidgetHelp}</AppText>}
    </ModalFrame>
  );
}

function ClockTab() {
  const { t } = useLanguage();
  const { settings, updateSettings } = useApp();
  const language = resolveLanguage(settings.clockLanguage ?? settings.language);
  const { isRTL } = language;
  const { clockSurface, clockBackground, clockColor, clockDotColor, clockStyle } = settings;
  const faces: ClockFace[] = isRTL ? ['persian', ...CLOCK_FONTS] : [...CLOCK_FONTS];
  const face = clockFace(settings.clockFont, isRTL);
  return (
    <>
      {hasDesktop && <DesktopSwitch widget="clock" label={t.onDesktop} />}
      <TileField
        label={t.style}
        options={CLOCK_STYLES.map((value) => ({ value, label: t.clockStyles[value] }))}
        value={clockStyle}
        onChange={(style) => updateSettings({ clockStyle: style })}
        sample={(style, color, dotColor) => {
          const look = { digits: '1025', font: face, height: Math.min(80, 88 / CLOCK_RATIO[style]), color, dotColor };
          return style === 'stacked' ? <ClockDigits {...look} /> : <Speaking language={language}><TimeFace style={style} {...look} /></Speaking>;
        }}
      />
      <LanguageField value={settings.clockLanguage} onChange={(clockLanguage) => updateSettings({ clockLanguage })} />
      {/* The first style shows no date. */}
      {clockStyle !== 'stacked' && <CalendarField value={settings.clockCalendar} onChange={(clockCalendar) => updateSettings({ clockCalendar })} />}
      {/* Hands have no digits. */}
      {clockStyle !== 'hands' && <FontField faces={faces} value={face} onChange={(font) => updateSettings({ clockFont: font === 'persian' ? null : font })} sample={(font, color, dotColor) => <ClockDigits digits="1025" font={font} height={72} color={color} dotColor={dotColor} />} />}
      <SizeField value={settings.clockSize} onChange={(clockSize) => updateSettings({ clockSize })} />
      <ColorField label={clockStyle === 'hands' ? t.textColor : t.digitColor} value={clockColor} onChange={(color) => updateSettings({ clockColor: color })} />
      <ColorField label={clockStyle === 'stacked' ? t.dotColor : t.secondColor} value={clockDotColor} onChange={(color) => updateSettings({ clockDotColor: color })} />
      <BackgroundField surface={clockSurface} color={clockBackground} onSurface={(surface) => updateSettings({ clockSurface: surface })} onColor={(color) => updateSettings({ clockBackground: color })} />
    </>
  );
}

function DayTab() {
  const { t } = useLanguage();
  const { settings, updateSettings } = useApp();
  const language = resolveLanguage(settings.dayLanguage ?? settings.language);
  const { isRTL, digits } = language;
  const { colors } = useTheme();
  const { dayStyle } = settings;
  const faces: DayFace[] = isRTL ? ['persian', ...DAY_FONTS] : [...DAY_FONTS];
  const today = useToday();
  const isDial = dayStyle === 'dial';
  return (
    <>
      {hasDesktop && <DesktopSwitch widget="date" label={t.dateOnDesktop} />}
      <TileField
        label={t.style}
        options={DAY_STYLES.map((value) => ({ value, label: t.dayStyles[value] }))}
        value={dayStyle}
        onChange={(style) => updateSettings({ dayStyle: style })}
        sample={(style, ink, accent) => <Speaking language={language}><DayFaceView style={style} day={today} width={86} height={78} font={settings.dayFont} ink={ink} accent={accent} behind={colors.background} /></Speaking>}
      />
      <LanguageField value={settings.dayLanguage} onChange={(dayLanguage) => updateSettings({ dayLanguage })} />
      <CalendarField value={settings.dayCalendar} onChange={(dayCalendar) => updateSettings({ dayCalendar })} />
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
      {Platform.OS === 'android' && hasPages(dayStyle) && <SwitchRow label={t.pages} help={t.pagesHelp} value={settings.daySwipes} onChange={(daySwipes) => updateSettings({ daySwipes })} />}
      {Platform.OS === 'android' && isDial && <SwitchRow label={t.toEdge} help={t.toEdgeHelp} value={settings.dayToEdge} onChange={(dayToEdge) => updateSettings({ dayToEdge })} />}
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

function DesktopSwitch({ widget, label }: { widget: DesktopWidget; label: string }) {
  const { t } = useLanguage();
  const [isOn, setOn] = useState(() => isOnDesktop(widget));
  const show = (next: boolean) => {
    setOn(next);
    showOnDesktop(widget, next);
  };
  return <SwitchRow label={label} help={t.onDesktopHelp} value={isOn} onChange={show} />;
}

function LanguageField({ value, onChange }: { value: LanguageId | null; onChange: (value: LanguageId | null) => void }) {
  const { t } = useLanguage();
  return (
    <View style={{ gap: space.sm }}>
      <AppText variant="label">{t.language}</AppText>
      <Segmented label={t.language} options={[{ value: null, label: t.asInApp }, { value: 'en', label: 'English' }, { value: 'fa', label: 'فارسی' }]} value={value} onChange={onChange} />
    </View>
  );
}

function CalendarField({ value, onChange }: { value: CalendarId | null; onChange: (value: CalendarId | null) => void }) {
  const { t } = useLanguage();
  return (
    <View style={{ gap: space.sm }}>
      <AppText variant="label">{t.calendarSystem}</AppText>
      <Segmented label={t.calendarSystem} options={[{ value: null, label: t.asInApp }, { value: 'gregorian', label: t.gregorian }, { value: 'shamsi', label: t.shamsi }]} value={value} onChange={onChange} />
    </View>
  );
}
