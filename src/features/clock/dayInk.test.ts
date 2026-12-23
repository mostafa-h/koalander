import { readColor } from '@/utils/color';

import { clockCard, dayCard, dayInk } from './dayInk';

it('keeps the text readable on any background', () => {
  expect(dayInk('solid', '#FAF9E0', null)).toBe('#1A1A1A');
  expect(dayInk('solid', '#1A1A1A', null)).toBe('#FFFFFF');
  expect(dayInk('solid', null, null)).toBeNull();
  expect(dayInk('clear', '#FAF9E0', null)).toBe('#FFFFFF');
  expect(dayInk('glass', null, '#F4653B')).toBe('#F4653B');
  expect(dayInk('frost', null, null)).toBe('#1A1A1A');
  expect(dayInk('frost', '#1A1A1A', null)).toBe('#FFFFFF');
});

it('picks a background that suits the text, unless one is chosen', () => {
  expect(clockCard('solid', null, '#FAF9E0')).toBe('#1F1F1E');
  expect(clockCard('frost', null, '#1A1A1A')).toBe('#F0F0F0');
  expect(clockCard('solid', '#F4653B', '#FAF9E0')).toBe('#F4653B');
  expect(dayCard('frost', null, '#FFFFFF')).toBe('#1F1F1E');
  expect(dayCard('frost', null, null)).toBe('#F0F0F0');
  expect(dayCard('solid', null, null)).toBeNull();
});

it('reads color codes', () => {
  expect(['#f80', 'FF8800', ' #Ff8800 '].map(readColor)).toEqual(['#FF8800', '#FF8800', '#FF8800']);
  expect(['', '#ff88', 'red', 'null'].map(readColor)).toEqual([null, null, null, null]);
});
