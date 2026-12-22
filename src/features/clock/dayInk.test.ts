import { readColor } from '@/utils/color';

import { dayInk } from './dayInk';

it('keeps the text readable on any background', () => {
  expect(dayInk('solid', '#FAF9E0', null)).toBe('#1A1A1A');
  expect(dayInk('solid', '#1A1A1A', null)).toBe('#FFFFFF');
  expect(dayInk('solid', null, null)).toBeNull();
  expect(dayInk('clear', '#FAF9E0', null)).toBe('#FFFFFF');
  expect(dayInk('glass', null, '#F4653B')).toBe('#F4653B');
});

it('reads color codes', () => {
  expect(['#f80', 'FF8800', ' #Ff8800 '].map(readColor)).toEqual(['#FF8800', '#FF8800', '#FF8800']);
  expect(['', '#ff88', 'red', 'null'].map(readColor)).toEqual([null, null, null, null]);
});
