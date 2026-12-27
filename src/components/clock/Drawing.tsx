import { Text, View } from 'react-native';
import Svg, { Circle, Path, Text as SvgText } from 'react-native-svg';

import { useLanguage } from '@/i18n/LanguageProvider';
import { contrast, isLight } from '@/utils/color';

/** `top` is read on the accent, and `behind` on the ink: the color of the card, unless that is too close to the ink. */
type Color = 'ink' | 'accent' | 'top' | 'behind';

interface Label {
  text: string;
  x: number;
  y: number;
  size: number;
  font: string;
  color?: Color;
  opacity?: number;
  align?: 'start' | 'center' | 'end';
  /** What is wider is cut short, or made smaller if it `fits`. */
  room: number;
  fits?: boolean;
}

/**
 * A picture with measures of its own, scaled to the space there is, with x from the side where
 * reading starts. The widgets draw the same way: see modules/home-widgets/.../Sketch.kt.
 */
export class Drawing {
  readonly labels: Label[] = [];
  /** Short ones, right in the middle of their place. */
  readonly numbers: { text: string; x: number; y: number; size: number; font: string; color: Color; opacity: number }[] = [];
  readonly circles: { x: number; y: number; radius: number; line: number; color: Color }[] = [];
  readonly rules: number[] = [];
  /** By how they look. */
  readonly discs = new Map<string, { color: Color; opacity: number; at: { x: number; y: number; radius: number }[] }>();

  constructor(
    readonly width: number,
    readonly height: number,
  ) {}

  text(text: string, x: number, y: number, size: number, font: string, more: Partial<Label> = {}) {
    this.labels.push({ text, x, y, size, font, room: this.width, ...more });
  }

  number(text: string, x: number, y: number, size: number, font: string, color: Color, opacity: number) {
    this.numbers.push({ text, x, y, size, font, color, opacity });
  }

  disc(x: number, y: number, radius: number, color: Color = 'ink', opacity = FULL) {
    const key = `${color}${opacity}`;
    const alike = this.discs.get(key) ?? { color, opacity, at: [] };
    alike.at.push({ x, y, radius });
    this.discs.set(key, alike);
  }

  circle(x: number, y: number, radius: number, line: number, color: Color) {
    this.circles.push({ x, y, radius, line, color });
  }

  rule(y: number) {
    this.rules.push(y);
  }
}

export const FULL = 0.92;
export const MUTED = 0.65;
export const FAINT = 0.24;
/** From the baseline to the middle of a digit, for its size. Vazirmatn's Persian digits are lower than Inter's. */
const middleOf = (font: string) => (font.startsWith('Vazirmatn') ? 0.326 : 0.364);
/** More discs of a kind than this are one shape. */
const FEW = 40;
/** The usual width of a letter, for its size. */
const LETTER = 0.6;

export function DrawingView({ drawing, width, colors: { behind, ...rest } }: { drawing: Drawing; width: number; colors: Record<Color, string> }) {
  const { isRTL } = useLanguage();
  const colors = { ...rest, behind: contrast(behind, rest.ink) >= 4.5 ? behind : isLight(rest.ink) ? '#1A1A1A' : '#FFFFFF' };
  const scale = width / drawing.width;
  const height = drawing.height * scale;
  const across = (x: number) => (isRTL ? drawing.width - x : x);
  const [near, far] = isRTL ? (['right', 'left'] as const) : (['left', 'right'] as const);
  return (
    <View style={{ width, height }}>
      <Svg width={width} height={height} viewBox={`0 0 ${drawing.width} ${drawing.height}`} style={{ position: 'absolute', top: 0, left: 0 }}>
        {[...drawing.discs].map(([key, { color, opacity, at }]) =>
          // A shape of its own has the smoothest edge, but a year has hundreds.
          at.length <= FEW ? (
            at.map(({ x, y, radius }) => <Circle key={`${key}/${x}/${y}`} cx={across(x)} cy={y} r={radius} fill={colors[color]} fillOpacity={opacity} />)
          ) : (
            <Path key={key} fill={colors[color]} fillOpacity={opacity} d={at.map(({ x, y, radius: r }) => `M${across(x) - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`).join('')} />
          ),
        )}
        {drawing.circles.map(({ x, y, radius, line, color }) => (
          <Circle key={`${x}/${y}`} cx={across(x)} cy={y} r={radius} fill="none" stroke={colors[color]} strokeWidth={line} />
        ))}
        {/* Lines of text are moved to whole pixels, which shows inside a small circle. */}
        {drawing.numbers.map(({ text, x, y, size, font, color, opacity }) => (
          <SvgText key={`${x}/${y}`} x={across(x)} y={y + size * middleOf(font)} textAnchor="middle" fontFamily={font} fontSize={size} fill={colors[color]} fillOpacity={opacity}>
            {text}
          </SvgText>
        ))}
        {drawing.rules.length > 0 && <Path stroke={colors.ink} strokeOpacity={FAINT} strokeWidth={1.5} d={drawing.rules.map((y) => `M0 ${y}H${drawing.width}`).join('')} />}
      </Svg>
      {drawing.labels.map(({ text, x, y, size, font, color = 'ink', opacity = FULL, align = 'start', room, fits = false }) => {
        const letters = (fits ? Math.min(size, room / (text.length * LETTER)) : size) * scale;
        const start = align === 'start' ? x : align === 'center' ? x - room / 2 : x - room;
        return (
          <Text
            key={`${x}/${y}/${text}`}
            allowFontScaling={false}
            numberOfLines={1}
            style={{ position: 'absolute', [near]: start * scale, top: y * scale - letters * 0.75, width: room * scale, fontFamily: font, fontSize: letters, lineHeight: letters * 1.5, includeFontPadding: false, textAlign: align === 'center' ? 'center' : align === 'start' ? near : far, writingDirection: isRTL ? 'rtl' : 'ltr', color: colors[color], opacity }}
          >
            {text}
          </Text>
        );
      })}
    </View>
  );
}
