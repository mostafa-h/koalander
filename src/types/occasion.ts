import type { CalendarId } from './settings';

/** A day that comes back every year in its own calendar, such as a birthday. */
export interface OccasionDraft {
  name: string;
  calendar: CalendarId;
  /** From 1 to 12. */
  month: number;
  day: number;
}

export interface Occasion extends OccasionDraft {
  id: string;
  createdAt: number;
  updatedAt: number;
}

/** An occasion as it falls on one particular day. */
export interface DayOccasion {
  key: string;
  name: string;
  isHoliday: boolean;
  /** Made by the person, rather than part of a ready-made set. */
  isOwn: boolean;
}
