import { clockFace, dayFace, dayFontFamily, type DayFace } from './clockFace';

it('follows the language until a font is chosen', () => {
  expect(clockFace(null, false)).toBe('aladin');
  expect(clockFace(null, true)).toBe('persian');
  expect(clockFace('bitcount', false)).toBe('bitcount');
  expect(clockFace('bitcount', true)).toBe('bitcount');
});

it('names a font for the numbers of every dial', () => {
  expect(dayFace(null, false)).toBe('inter');
  expect(dayFace(null, true)).toBe('persian');
  expect(['inter', 'persian', 'latin', 'koalander'].map((face) => dayFontFamily(face as DayFace))).toEqual(['dial_latin', 'Vazirmatn_700Bold', 'dial_abril', 'dial_koalander']);
});
