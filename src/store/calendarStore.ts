import { create } from 'zustand';

import type { DayKey } from '@/types/event';
import { isSameMonth, monthFromIndex, monthIndexOf, shiftMonth } from '@/utils/calendar';
import type { CalendarSystem } from '@/utils/calendarSystem';
import { toDayKey } from '@/utils/days';

interface CalendarState {
  selectedDay: DayKey;
  isCollapsed: boolean;
  select: (day: DayKey) => void;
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
  isCollapsed: false,
  select: (day) => set({ selectedDay: day }),
  showMonth: (month, calendar) => set({ selectedDay: landingDay(month, calendar) }),
  moveMonth: (amount, calendar) => set((s) => ({ selectedDay: landingDay(shiftMonth(s.selectedDay, amount, calendar), calendar) })),
  goToToday: () => set({ selectedDay: toDayKey(Date.now()) }),
  toggleCollapsed: () => set((s) => ({ isCollapsed: !s.isCollapsed })),
}));
