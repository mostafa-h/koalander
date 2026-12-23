/** Reads `#F80`, `ff8800` or `#FF8800` as `#FF8800`. Returns null when it is not a color. */
export function readColor(text: string): string | null {
  const match = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(text.trim());
  if (!match?.[1]) return null;
  const code = match[1].length === 3 ? match[1].replace(/./g, '$&$&') : match[1];
  return `#${code.toUpperCase()}`;
}

type Parts = [number, number, number];
const partsOf = (color: string): Parts => [1, 3, 5].map((at) => parseInt(color.slice(at, at + 2), 16)) as Parts;
const colorOf = (parts: readonly number[]): string => `#${parts.map((part) => Math.round(part).toString(16).padStart(2, '0')).join('').toUpperCase()}`;

/** The brightness of a `#RRGGBB` color to the eye, 0 to 1, by the WCAG formula. */
function luminance(color: string): number {
  const [r, g, b] = partsOf(color).map((value) => {
    const part = value / 255;
    return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
  }) as Parts;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Whether black is easier to read on this color than white. */
export const isLight = (color: string): boolean => luminance(color) > 0.179;

/** From 1, the same, to 21, black on white. */
export function contrast(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

/** `amount` of the second color in the first. */
export function mix(a: string, b: string, amount: number): string {
  const other = partsOf(b);
  return colorOf(partsOf(a).map((part, i) => part + ((other[i] ?? 0) - part) * amount));
}

/** The color, moved toward black or white only as far as it takes to stand out from `back`. */
export function clearerOn(back: string, color: string, ratio: number): string {
  const end = isLight(back) ? '#000000' : '#FFFFFF';
  for (let amount = 0; amount < 1; amount += 0.02) {
    const next = mix(color, end, amount);
    if (contrast(next, back) >= ratio) return next;
  }
  return end;
}

/** The hue of a color with another lightness, and no more than `most` of its saturation. */
export function tinted(color: string, most: number, lightness: number): string {
  const parts = partsOf(color).map((part) => part / 255);
  const [high, low] = [Math.max(...parts), Math.min(...parts)];
  const middle = (high + low) / 2;
  const saturation = high === low ? 0 : (high - low) / (1 - Math.abs(2 * middle - 1));
  const reach = Math.min(saturation, most) * (1 - Math.abs(2 * lightness - 1));
  // Where each part lies between the lowest and the highest stays the same, which keeps the hue.
  return colorOf(parts.map((part) => 255 * (lightness - reach / 2 + (high === low ? 0.5 * reach : ((part - low) / (high - low)) * reach))));
}
