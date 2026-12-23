import { angleAt, restingDay } from './dialMath';

it('measures the finger around the circle', () => {
  expect(angleAt(300, 0)).toBe(0);
  expect(angleAt(300, 300)).toBeCloseTo(45);
  expect(angleAt(300, -300)).toBeCloseTo(-45);
});

it('settles on a day, further when flung', () => {
  expect(restingDay(0.4, 0)).toBe(0);
  expect(restingDay(0.6, 0)).toBe(1);
  expect(restingDay(-2.2, 0)).toBe(-2);
  expect(restingDay(1.2, 10)).toBe(3);
  expect(restingDay(0, -500)).toBe(-4);
});
