import { darkPalette, lightPalette } from '@/theme/tokens';
import { GRADIENTS } from '@/types/settings';
import { contrast, mix } from '@/utils/color';

import { numberOn, shadeOf } from './dayFill';

const DAYS = Array.from({ length: 31 }, (_, i) => i + 1);
const shades = (fill: (typeof GRADIENTS)[number], today: number, colors = lightPalette) => DAYS.map((day) => shadeOf(fill, colors, day, today, 31));
const strength = (color: string | null) => (color ? contrast(color, lightPalette.background) : NaN);

it('grows stronger up to today and fades after it', () => {
  const month = shades('fade', 16);
  expect(month[15]).toBeNull();
  expect(month[14]).toBe(lightPalette.primary);
  expect(month[16]).toBe(lightPalette.primary);
  // 90 percent transparent.
  expect(month[0]).toBe(mix(lightPalette.background, lightPalette.primary, 0.1));
  expect(month[30]).toBe(month[0]);
  for (let i = 1; i < 15; i++) expect(strength(month[i] ?? null)).toBeGreaterThan(strength(month[i - 1] ?? null));
  for (let i = 17; i < 31; i++) expect(strength(month[i] ?? null)).toBeLessThan(strength(month[i - 1] ?? null));
});

it('runs through whole months that are over or to come', () => {
  const over = shades('gentle', 32);
  expect(over[30]).toBe(lightPalette.primary);
  expect(strength(over[0] ?? null)).toBeLessThan(strength(over[30] ?? null));
  const coming = shades('two', 0);
  expect(coming[0]).toBe(mix(lightPalette.background, lightPalette.accent, 0.85));
  expect(strength(coming[30] ?? null)).toBeLessThan(strength(coming[0] ?? null));
});

it('has a readable number on every day, wherever today is', () => {
  for (const colors of [lightPalette, darkPalette])
    for (const fill of GRADIENTS)
      for (let today = 0; today <= 32; today++)
        for (const shade of shades(fill, today, colors)) {
          if (shade !== null) expect(contrast(shade, numberOn(shade, colors))).toBeGreaterThanOrEqual(4.5);
        }
});
