/** A calendar date with no time or zone, as `yyyy-MM-dd`. Sorts correctly as text. */
export type DayKey = string;

export type EventTiming =
  | { isAllDay: false; startAt: number; endAt: number }
  /** `endDate` is inclusive. */
  | { isAllDay: true; startDate: DayKey; endDate: DayKey };

export type EventDraft = EventTiming & {
  title: string;
  description: string;
  categoryId: string | null;
  /** IANA zone the event was planned in. */
  timeZone: string;
};

export type CalendarEvent = EventDraft & { id: string; createdAt: number; updatedAt: number };

export type CategoryColor = 'moss' | 'clay' | 'ochre' | 'slate' | 'plum' | 'teal' | 'rose' | 'stone';

export interface CategoryDraft {
  name: string;
  color: CategoryColor;
}

export interface Category extends CategoryDraft {
  id: string;
  sortOrder: number;
  createdAt: number;
  updatedAt: number;
}
