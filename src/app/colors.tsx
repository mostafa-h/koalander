import { Plus, Trash2 } from 'lucide-react-native';
import { Platform, View } from 'react-native';
import { SvgXml } from 'react-native-svg';

import { AppText } from '@/components/common/AppText';
import { Button } from '@/components/common/Button';
import { ColorField } from '@/components/common/ColorField';
import { ModalFrame } from '@/components/common/ModalFrame';
import { TileField } from '@/components/common/TileField';
import { useApp } from '@/features/app/AppProvider';
import { iconSvg } from '@/features/appearance/appIcons';
import { useLanguage } from '@/i18n/LanguageProvider';
import { canChangeIcon } from '@/services/appIcon';
import { useToastStore } from '@/store/toastStore';
import { findScheme, isWeakAccent, MOST_OWN, paletteOf, SCHEMES, type Scheme } from '@/theme/palettes';
import { themedStyles, useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';
import { APP_ICONS } from '@/types/settings';

export default function ColorsScreen() {
  const styles = useStyles();
  const { t, digits } = useLanguage();
  const { settings, updateSettings } = useApp();
  const showToast = useToastStore((s) => s.show);
  const { ownSchemes, appIcon } = settings;
  const chosen = findScheme(settings.scheme, ownSchemes);
  const own = ownSchemes.find((s) => s.id === chosen.id);
  const options = [
    ...SCHEMES.map(({ id }) => ({ value: id, label: `${t.paperNames[id]}${t.and}${t.accentNames[id]?.toLowerCase()}` })),
    ...ownSchemes.map(({ id }, index) => ({ value: id, label: ownSchemes.length === 1 ? t.ownColors : `${t.ownColors} ${digits(index + 1)}` })),
  ];

  // Starts from what is shown, so that one color can be changed and the other kept.
  const add = () => {
    const last = Math.max(0, ...ownSchemes.map((s) => Number(s.id.slice(4)) || 0));
    const id = `own-${last + 1}`;
    updateSettings({ scheme: id, ownSchemes: [...ownSchemes, { id, paper: chosen.paper, accent: chosen.accent }] });
  };
  const change = (part: Partial<Scheme>) => updateSettings({ ownSchemes: ownSchemes.map((s) => (s.id === chosen.id ? { ...s, ...part } : s)) });
  const remove = () => {
    updateSettings({ scheme: SCHEMES[0]?.id, ownSchemes: ownSchemes.filter((s) => s.id !== chosen.id) });
    showToast(t.colorsDeleted, { label: t.undo, run: () => updateSettings({ scheme: chosen.id, ownSchemes }) });
  };

  return (
    <ModalFrame title={t.appColors}>
      <TileField label={t.palette} options={options} value={chosen.id} onChange={(scheme) => updateSettings({ scheme })} sample={(id) => <Sample scheme={findScheme(id, ownSchemes)} />} />
      {own && (
        <View style={styles.editor}>
          <ColorField label={t.background} swatches={SCHEMES.map(({ id, paper }) => ({ color: paper, name: t.paperNames[id] ?? id }))} value={own.paper} onChange={(paper) => change({ paper })} />
          <ColorField label={t.accent} swatches={SCHEMES.map(({ id, accent }) => ({ color: accent, name: t.accentNames[id] ?? id }))} value={own.accent} onChange={(accent) => change({ accent })} />
          {isWeakAccent(own.accent) && <AppText variant="small" accessibilityLiveRegion="polite">{t.weakAccent}</AppText>}
          <AppText variant="small" color="muted">{t.ownColorsHelp}</AppText>
          <Button kind="danger" icon={Trash2} label={t.deleteColors} onPress={remove} />
        </View>
      )}
      {ownSchemes.length < MOST_OWN && <Button kind="outline" icon={Plus} label={t.newColors} onPress={add} />}
      {canChangeIcon && (
        <View style={styles.group}>
          <TileField label={t.appIcon} options={APP_ICONS.map((id) => ({ value: id, label: t.iconNames[id] ?? t.accentNames[id] ?? id }))} value={appIcon} onChange={(id) => updateSettings({ appIcon: id })} sample={(id) => <SvgXml xml={iconSvg(id)} width={60} height={60} />} />
          <AppText variant="small" color="muted">{Platform.OS === 'web' ? t.tabIconHelp : t.appIconHelp}</AppText>
        </View>
      )}
    </ModalFrame>
  );
}

/** A day that is over, the chosen one, and one to come. */
function Sample({ scheme }: { scheme: Scheme }) {
  const styles = useStyles();
  const { isDark } = useTheme();
  const palette = paletteOf(scheme, isDark);
  return (
    <View style={[styles.sample, { backgroundColor: palette.background, borderColor: palette.border }]}>
      {[palette.primary, palette.accent, palette.secondary].map((color, index) => <View key={index} style={[styles.day, { backgroundColor: color }]} />)}
    </View>
  );
}

const useStyles = themedStyles((c) => ({
  editor: { gap: space.lg, padding: space.lg, borderWidth: 1, borderColor: c.border, borderRadius: radius.md, backgroundColor: c.surface },
  group: { gap: space.sm },
  sample: { width: 82, height: 52, borderRadius: radius.sm + 2, borderWidth: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4 },
  day: { width: 20, height: 20, borderRadius: radius.pill },
}));
