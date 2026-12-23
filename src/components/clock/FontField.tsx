import type { ReactNode } from 'react';

import type { ClockFace, DayFace } from '@/features/clock/clockFace';
import { useStrings } from '@/i18n/LanguageProvider';

import { TileField } from '../common/TileField';

interface Props<F> {
  faces: readonly F[];
  value: F;
  onChange: (face: F) => void;
  /** Shows a face in its own digits. */
  sample: (face: F, color: string, accent: string) => ReactNode;
}

export function FontField<F extends ClockFace | DayFace>({ faces, ...props }: Props<F>) {
  const t = useStrings();
  const names: Record<ClockFace | DayFace, string> = { inter: 'Inter', aladin: 'Aladin', arizonia: 'Arizonia', imperial: 'Imperial Script', bitcount: 'Bitcount', koalander: 'Koalander', latin: 'Abril Fatface', persian: t.persianDigits };
  return <TileField label={t.font} options={faces.map((face) => ({ value: face, label: names[face] }))} {...props} />;
}
