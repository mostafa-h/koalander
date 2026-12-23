import { clockFace } from './clockFace';

it('follows the language until a font is chosen', () => {
  expect(clockFace(null, false)).toBe('aladin');
  expect(clockFace(null, true)).toBe('persian');
  expect(clockFace('bitcount', false)).toBe('bitcount');
  expect(clockFace('bitcount', true)).toBe('bitcount');
});
