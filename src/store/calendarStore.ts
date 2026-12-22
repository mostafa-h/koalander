import { create } from 'zustand';

import type { DayKey } from '@/types/event';
import { isSameMonth, shiftMonth } from '@/utils/calendar';
import { toDayKey } from '@/utils/days';

interface CalendarState {
  selectedDay: DayKey;
  /** Any day in the month on screen. It can differ from the selected day while browsing. */
  visibleMonth: DayKey;
  isCollapsed: boolean;
  select: (day: DayKey) => void;
  showMonth: (month: DayKey) => void;
  moveMonth: (amount: number) => void;
  goToToday: () => void;
  toggleCollapsed: () => void;
}

export const useCalendarStore = create<CalendarState>((set) => ({
  selectedDay: toDayKey(Date.now()),
  visibleMonth: toDayKey(Date.now()),
  isCollapsed: false,
  select: (day) => set((s) => ({ selectedDay: day, visibleMonth: isSameMonth(day, s.visibleMonth) ? s.visibleMonth : day })),
  showMonth: (month) => set({ visibleMonth: month }),
  moveMonth: (amount) => set((s) => ({ visibleMonth: shiftMonth(`${s.visibleMonth.slice(0, 7)}-01`, amount) })),
  goToToday: () => set({ selectedDay: toDayKey(Date.now()), visibleMonth: toDayKey(Date.now()) }),
  toggleCollapsed: () => set((s) => ({ isCollapsed: !s.isCollapsed, visibleMonth: s.selectedDay })),
}));
