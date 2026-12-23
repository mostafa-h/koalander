import { Plus, Search, Settings } from 'lucide-react-native';
import { Pressable, View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';

import { usePreferences } from '@/features/settings/usePreferences';
import { useLanguage } from '@/i18n/LanguageProvider';
import { themedStyles, useTheme } from '@/theme/ThemeProvider';
import { font, radius, space, TOUCH } from '@/theme/tokens';
import { useToday } from '@/utils/useToday';

import { AppText } from '../common/AppText';
import { IconButton } from '../common/Button';
import { useDirectionIcons } from '../common/useDirectionIcons';

interface Props {
  showsToday: boolean;
  onToday: () => void;
  onMove: (months: number) => void;
  onSearch: () => void;
  onCreate: () => void;
  onSettings: () => void;
}

/** Everything the calendar can do, along the top edge. */
export function TopBar({ showsToday, onToday, onMove, onSearch, onCreate, onSettings }: Props) {
  const styles = useStyles();
  const { colors } = useTheme();
  const { t } = useLanguage();
  const { Back, Forward } = useDirectionIcons();
  return (
    <View role="toolbar" style={styles.bar}>
      {showsToday && <IconButton icon={TodayIcon} label={t.today} onPress={onToday} />}
      <IconButton icon={Back} label={t.previousMonth} onPress={() => onMove(-1)} />
      <IconButton icon={Forward} label={t.nextMonth} onPress={() => onMove(1)} />
      <IconButton icon={Search} label={t.searchEvents} onPress={onSearch} />
      <Pressable accessibilityRole="button" accessibilityLabel={t.newEvent} onPress={onCreate} style={({ pressed }) => [styles.create, pressed && styles.pressed]}>
        <View style={styles.disc}>
          <Plus size={21} color={colors.onAccent} strokeWidth={2.25} />
        </View>
      </Pressable>
      <IconButton icon={Settings} label={t.settings} onPress={onSettings} />
    </View>
  );
}

/** A calendar page with today's date on it. */
function TodayIcon({ color, strokeWidth }: { color?: string; strokeWidth?: number }) {
  const { digits } = useLanguage();
  const { calendar } = usePreferences();
  const day = calendar.partsOf(useToday()).day;
  return (
    <View style={{ width: 25, height: 25 }}>
      <Svg width={25} height={25} viewBox="0 0 25 25" fill="none">
        <Rect x={2.5} y={4.5} width={20} height={18} rx={4} stroke={color} strokeWidth={strokeWidth} />
        <Path d="M8 2.2V6M17 2.2V6" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
      </Svg>
      <AppText maxFontSizeMultiplier={1} style={{ position: 'absolute', left: 0, right: 0, top: 7, textAlign: 'center', fontSize: 11, lineHeight: 14, fontFamily: font.semibold, includeFontPadding: false }}>{digits(day)}</AppText>
    </View>
  );
}

const useStyles = themedStyles((c) => ({
  bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', minHeight: TOUCH, marginEnd: -space.sm },
  create: { width: TOUCH, height: TOUCH, alignItems: 'center', justifyContent: 'center' },
  disc: { width: 34, height: 34, borderRadius: radius.pill, backgroundColor: c.accent, alignItems: 'center', justifyContent: 'center' },
  pressed: { opacity: 0.6 },
}));
