import { create } from 'zustand';

import type { DayKey } from '@/types/event';
import { isSameMonth, shiftMonth } from '@/utils/calendar';
import { toDayKey } from '@/utils/days';

interface CalendarState {
  selectedDay: DayKey;
  isCollapsed: boolean;
  select: (day: DayKey) => void;
  /** Chooses today when it is in that month, otherwise the first. */
  showMonth: (month: DayKey) => void;
  moveMonth: (amount: number) => void;
  goToToday: () => void;
  toggleCollapsed: () => void;
}

const landingDay = (month: DayKey): DayKey => {
  const today = toDayKey(Date.now());
  return isSameMonth(month, today) ? today : `${month.slice(0, 7)}-01`;
};

export const useCalendarStore = create<CalendarState>((set) => ({
  selectedDay: toDayKey(Date.now()),
  isCollapsed: false,
  select: (day) => set({ selectedDay: day }),
  showMonth: (month) => set({ selectedDay: landingDay(month) }),
  moveMonth: (amount) => set((s) => ({ selectedDay: landingDay(shiftMonth(s.selectedDay, amount)) })),
  goToToday: () => set({ selectedDay: toDayKey(Date.now()) }),
  toggleCollapsed: () => set((s) => ({ isCollapsed: !s.isCollapsed })),
}));
