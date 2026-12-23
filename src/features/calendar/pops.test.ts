import { GROW_MS, popNotes, popScale, popsLast, SEED } from './pops';

it('grows a circle from a seed to full size, a little past it on the way', () => {
  expect(popScale(-50)).toBeCloseTo(SEED);
  expect(popScale(GROW_MS)).toBe(1);
  expect(popScale(5000)).toBe(1);
  expect(Math.max(...Array.from({ length: 33 }, (_, i) => popScale(i * 10)))).toBeGreaterThan(1.03);
});

it('keeps the sound within the movement', () => {
  for (const count of [7, 42]) {
    const notes = popNotes(count);
    expect((notes.at(-1)?.at ?? 0) * 1000).toBeLessThan(popsLast(count));
    expect(notes.at(-1)?.pitch).toBeGreaterThan(notes[0]?.pitch ?? 0);
  }
  expect(popNotes(42)).toHaveLength(14);
});
