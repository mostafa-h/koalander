import { contrast } from '@/utils/color';

import { accentOnCard, findScheme, isWeakAccent, paletteOf, SCHEMES } from './palettes';
import { darkPalette, lightPalette } from './tokens';

const parts = ['00', '40', '80', 'C0', 'FF'];
const colors = parts.flatMap((r) => parts.flatMap((g) => parts.map((b) => `#${r}${g}${b}`)));

it('keeps everything readable with any two colors', () => {
  const pairs = [...SCHEMES, ...colors.map((paper, i) => ({ id: 'own', paper, accent: colors[(i * 37) % colors.length] ?? '#000000' }))];
  for (const scheme of pairs) {
    for (const p of [paletteOf(scheme, false), paletteOf(scheme, true)]) {
      const failed: string[] = [];
      const needs = (name: string, a: string, b: string, ratio: number) => contrast(a, b) < ratio && failed.push(`${name} ${a} on ${b}`);
      for (const back of [p.background, p.surface]) {
        needs('text', p.text, back, 7);
        needs('muted', p.muted, back, 4.5);
        needs('danger', p.danger, back, 4.5);
        for (const color of Object.values(p.category)) needs('category', color, back, 3);
      }
      needs('primary', p.onPrimary, p.primary, 7);
      needs('accent', p.onAccent, p.accent, 4.5);
      needs('future', p.text, p.secondary, 4.5);
      needs('number', p.accentInk, p.background, 2);
      expect({ scheme, failed }).toEqual({ scheme, failed: [] });
    }
  }
});

it('uses a chosen background as it is when it can be read on', () => {
  expect(paletteOf({ id: 'own', paper: '#FFD800', accent: '#2450FF' }, false)).toMatchObject({ background: '#FFD800', accent: '#2450FF' });
});

it('falls back to its own colors', () => {
  expect(paletteOf(findScheme('gone', []), false)).toBe(lightPalette);
  expect(paletteOf(findScheme('orange', []), true)).toBe(darkPalette);
  expect(findScheme('own-1', [{ id: 'own-1', paper: '#FFFFFF', accent: '#FF0000' }]).accent).toBe('#FF0000');
});

it('knows accents that do not stand out', () => {
  expect(['#000000', '#FFFFFF', '#888888', '#000060'].map(isWeakAccent)).toEqual([true, true, true, true]);
  expect(SCHEMES.some((s) => isWeakAccent(s.accent))).toBe(false);
  expect(accentOnCard('#F4653B')).toBe('#F4653B');
  expect(contrast(accentOnCard('#FFC400'), '#F0F0F0')).toBeGreaterThanOrEqual(2);
});
