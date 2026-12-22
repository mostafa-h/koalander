import { ChevronLeft, ChevronRight, type LucideIcon } from 'lucide-react-native';

import { useLanguage } from '@/i18n/LanguageProvider';

/** Arrows that point back and forward in the reading direction. */
export function useDirectionIcons(): { Back: LucideIcon; Forward: LucideIcon } {
  return useLanguage().isRTL ? { Back: ChevronRight, Forward: ChevronLeft } : { Back: ChevronLeft, Forward: ChevronRight };
}
