import { darkPalette, lightPalette } from './tokens';

const luminance = (hex: string) => {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => {
  const [hi = 0, lo = 0] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

describe.each([['light', lightPalette], ['dark', darkPalette]])('%s palette', (_name, p) => {
  it.each([p.background, p.surface])('has readable text on %s', (back) => {
    for (const color of [p.text, p.muted, p.primary, p.danger]) expect(contrast(color, back)).toBeGreaterThanOrEqual(4.5);
  });
  it('has readable text on the primary color', () => {
    expect(contrast(p.onPrimary, p.primary)).toBeGreaterThanOrEqual(4.5);
  });
  it('has readable numbers on every kind of day', () => {
    expect(contrast(p.onAccent, p.accent)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(p.text, p.secondary)).toBeGreaterThanOrEqual(4.5);
  });
  it('has category colors that stand out', () => {
    for (const color of Object.values(p.category)) expect(contrast(color, p.surface)).toBeGreaterThanOrEqual(3);
  });
});
