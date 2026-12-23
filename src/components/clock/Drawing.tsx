import { Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { useLanguage } from '@/i18n/LanguageProvider';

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
  /** Shown in front of the text, quieter. */
  before?: string;
}

/**
 * A picture with measures of its own, scaled to the space there is, with x from the side where
 * reading starts. The widgets draw the same way: see modules/home-widgets/.../Sketch.kt.
 */
export class Drawing {
  readonly labels: Label[] = [];
  readonly circles: { x: number; y: number; radius: number; line: number; color: Color }[] = [];
  readonly rules: number[] = [];
  /** Discs that look alike are one shape: a year has hundreds. */
  readonly discs = new Map<string, { color: Color; opacity: number; at: { x: number; y: number; radius: number }[] }>();

  constructor(
    readonly width: number,
    readonly height: number,
  ) {}

  text(text: string, x: number, y: number, size: number, font: string, more: Partial<Label> = {}) {
    this.labels.push({ text, x, y, size, font, room: this.width, ...more });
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
/** The usual width of a letter, for its size. */
const LETTER = 0.6;

export function DrawingView({ drawing, width, colors }: { drawing: Drawing; width: number; colors: Record<Color, string> }) {
  const { isRTL } = useLanguage();
  const scale = width / drawing.width;
  const height = drawing.height * scale;
  const across = (x: number) => (isRTL ? drawing.width - x : x);
  const [near, far] = isRTL ? (['right', 'left'] as const) : (['left', 'right'] as const);
  return (
    <View style={{ width, height }}>
      <Svg width={width} height={height} viewBox={`0 0 ${drawing.width} ${drawing.height}`} style={{ position: 'absolute', top: 0, left: 0 }}>
        {[...drawing.discs].map(([key, { color, opacity, at }]) => (
          <Path key={key} fill={colors[color]} fillOpacity={opacity} d={at.map(({ x, y, radius: r }) => `M${across(x) - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`).join('')} />
        ))}
        {drawing.circles.map(({ x, y, radius, line, color }) => (
          <Circle key={`${x}/${y}`} cx={across(x)} cy={y} r={radius} fill="none" stroke={colors[color]} strokeWidth={line} />
        ))}
        {drawing.rules.length > 0 && <Path stroke={colors.ink} strokeOpacity={FAINT} strokeWidth={1.5} d={drawing.rules.map((y) => `M0 ${y}H${drawing.width}`).join('')} />}
      </Svg>
      {drawing.labels.map(({ text, x, y, size, font, color = 'ink', opacity = FULL, align = 'start', room, fits = false, before }) => {
        const letters = (fits ? Math.min(size, room / (text.length * LETTER)) : size) * scale;
        const start = align === 'start' ? x : align === 'center' ? x - room / 2 : x - room;
        return (
          <Text
            key={`${x}/${y}/${text}`}
            allowFontScaling={false}
            numberOfLines={1}
            style={{ position: 'absolute', [near]: start * scale, top: y * scale - letters * 0.75, width: room * scale, fontFamily: font, fontSize: letters, lineHeight: letters * 1.5, includeFontPadding: false, textAlign: align === 'center' ? 'center' : align === 'start' ? near : far, writingDirection: isRTL ? 'rtl' : 'ltr', color: colors[color], opacity }}
          >
            {before !== undefined && <Text style={{ fontFamily: isRTL ? 'Vazirmatn_400Regular' : 'Inter_400Regular', opacity: MUTED }}>{`${before}  `}</Text>}
            {text}
          </Text>
        );
      })}
    </View>
  );
}
