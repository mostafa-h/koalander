import { measureMonth, widestGap } from './measures';

const PHONE = 358;

it('keeps the usual look until a space is chosen', () => {
  expect(measureMonth(PHONE, 50, null)).toEqual({ size: 40, row: 50 });
});

it('puts the circles as far apart as chosen, both ways', () => {
  expect(measureMonth(PHONE, 50, 0)).toEqual({ size: 50, column: 50, row: 50 });
  expect(measureMonth(PHONE, 50, 10)).toEqual({ size: 40, column: 50, row: 50 });
});

it('makes the circles smaller where the space would not fit, and never too wide or high', () => {
  let last = Infinity;
  for (const [width, row] of [[PHONE, 50], [288, 42], [476, 62]] as const) {
    last = Infinity;
    for (let gap = 0; gap <= 40; gap++) {
      const m = measureMonth(width, row, gap);
      expect(m.size).toBeGreaterThanOrEqual(22);
      expect(m.size).toBeLessThanOrEqual(last);
      expect(m.row).toBeLessThanOrEqual(row + 6);
      expect(7 * m.size + 6 * ((m.column ?? 0) - m.size)).toBeLessThanOrEqual(width);
      last = m.size;
    }
  }
  expect(measureMonth(PHONE, 50, 30)).toEqual({ size: 25, column: 55, row: 55 });
  expect(widestGap(PHONE)).toBe(34);
  expect(widestGap(476)).toBe(40);
});
