import places from '../../../assets/sounds.json';
import { SOUNDS } from '@/types/settings';

import { GROW_MS, popScale, SEED } from './pops';

it('grows a circle from a seed to full size, a little past it on the way', () => {
  expect(popScale(-50)).toBeCloseTo(SEED);
  expect(popScale(GROW_MS)).toBe(1);
  expect(popScale(5000)).toBe(1);
  expect(Math.max(...Array.from({ length: 33 }, (_, i) => popScale(i * 10)))).toBeGreaterThan(1.03);
});

it('finds every sound at a place of its own', () => {
  expect(SOUNDS).toHaveLength(24);
  const spans = Object.values(places).flatMap(({ month, week }) => [month, week]);
  let end = -1;
  for (const [start = 0, length = 0] of spans) {
    expect(start).toBeGreaterThan(end);
    expect(length).toBeGreaterThan(0.3);
    end = start + length;
  }
});
