/** Reads `#F80`, `ff8800` or `#FF8800` as `#FF8800`. Returns null when it is not a color. */
export function readColor(text: string): string | null {
  const match = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(text.trim());
  if (!match?.[1]) return null;
  const code = match[1].length === 3 ? match[1].replace(/./g, '$&$&') : match[1];
  return `#${code.toUpperCase()}`;
}
