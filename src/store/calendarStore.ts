import { create } from 'zustand';

import type { DayKey } from '@/types/event';
import { isSameMonth, monthFromIndex, monthIndexOf, shiftMonth } from '@/utils/calendar';
import type { CalendarSystem } from '@/utils/calendarSystem';
import { toDayKey } from '@/utils/days';

interface CalendarState {
  /** The day the calendar stands at. */
  selectedDay: DayKey;
  /** Whether the person chose it, which shows what is in it. */
  isChosen: boolean;
  isCollapsed: boolean;
  select: (day: DayKey) => void;
  /** A tap: the same day once more lets go of it. */
  toggle: (day: DayKey) => void;
  release: () => void;
  /** Moves on without choosing. */
  moveTo: (day: DayKey) => void;
  /** Chooses today when it is in that month, otherwise the first. */
  showMonth: (month: DayKey, calendar: CalendarSystem) => void;
  moveMonth: (amount: number, calendar: CalendarSystem) => void;
  goToToday: () => void;
  toggleCollapsed: () => void;
}

const landingDay = (month: DayKey, calendar: CalendarSystem): DayKey => {
  const today = toDayKey(Date.now());
  return isSameMonth(month, today, calendar) ? today : monthFromIndex(monthIndexOf(month, calendar), calendar);
};

export const useCalendarStore = create<CalendarState>((set) => ({
  selectedDay: toDayKey(Date.now()),
  isChosen: false,
  isCollapsed: false,
  select: (day) => set({ selectedDay: day, isChosen: true }),
  toggle: (day) => set((s) => ({ selectedDay: day, isChosen: !(s.isChosen && s.selectedDay === day) })),
  release: () => set({ isChosen: false }),
  moveTo: (day) => set({ selectedDay: day, isChosen: false }),
  showMonth: (month, calendar) => set({ selectedDay: landingDay(month, calendar), isChosen: false }),
  moveMonth: (amount, calendar) => set((s) => ({ selectedDay: landingDay(shiftMonth(s.selectedDay, amount, calendar), calendar), isChosen: false })),
  goToToday: () => set({ selectedDay: toDayKey(Date.now()), isChosen: false }),
  toggleCollapsed: () => set((s) => ({ isCollapsed: !s.isCollapsed })),
}));
