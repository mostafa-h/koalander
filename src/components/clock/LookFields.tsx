import { Platform, View } from 'react-native';

import { useStrings } from '@/i18n/LanguageProvider';
import { space } from '@/theme/tokens';
import { SIZES, SURFACES, type Size, type Surface } from '@/types/settings';

import { AppText } from '../common/AppText';
import { Segmented } from '../common/Segmented';
import { ColorField } from '../common/ColorField';

export function SizeField({ value, onChange }: { value: Size; onChange: (size: Size) => void }) {
  const t = useStrings();
  return (
    <View style={{ gap: space.sm }}>
      <AppText variant="label">{t.size}</AppText>
      <Segmented label={t.size} options={SIZES.map((size) => ({ value: size, label: t.sizes[size] }))} value={value} onChange={onChange} />
    </View>
  );
}

interface BackgroundProps {
  surface: Surface;
  color: string | null;
  onSurface: (surface: Surface) => void;
  onColor: (color: string | null) => void;
}

export function BackgroundField({ surface, color, onSurface, onColor }: BackgroundProps) {
  const t = useStrings();
  const labels: Record<Surface, string> = { solid: t.solid, glass: t.glass, frost: t.frost, clear: t.transparent };
  return (
    <>
      <View style={{ gap: space.sm }}>
        <AppText variant="label">{t.background}</AppText>
        <Segmented label={t.background} options={SURFACES.map((value) => ({ value, label: labels[value] }))} value={surface} onChange={onSurface} />
        {Platform.OS === 'android' && (surface === 'glass' || surface === 'frost') && <AppText variant="small" color="muted">{t.noBlur}</AppText>}
      </View>
      {surface !== 'clear' && <ColorField allowsAuto label={t.backgroundColor} value={color} onChange={onColor} />}
    </>
  );
}
