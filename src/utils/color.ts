/** Reads `#F80`, `ff8800` or `#FF8800` as `#FF8800`. Returns null when it is not a color. */
export function readColor(text: string): string | null {
  const match = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(text.trim());
  if (!match?.[1]) return null;
  const code = match[1].length === 3 ? match[1].replace(/./g, '$&$&') : match[1];
  return `#${code.toUpperCase()}`;
}

/** Whether black is easier to read on this `#RRGGBB` color than white, by the WCAG contrast formula. */
export function isLight(color: string): boolean {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map((at) => {
    const part = parseInt(color.slice(at, at + 2), 16) / 255;
    return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.179;
}
