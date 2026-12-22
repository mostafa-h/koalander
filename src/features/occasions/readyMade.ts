import type { Messages } from '@/i18n/en';
import type { CalendarId } from '@/types/settings';

export type OccasionName = keyof Messages['occasionNames'];

interface ReadyMade {
  month: number;
  day: number;
  name: OccasionName;
  isHoliday?: true;
}

/**
 * Fixed days of the Iranian solar calendar. Religious days follow the lunar calendar and are
 * confirmed by sighting the moon, so they cannot be worked out here.
 */
const iranian: ReadyMade[] = [
  { month: 1, day: 1, name: 'nowruz', isHoliday: true },
  { month: 1, day: 2, name: 'nowruzHoliday', isHoliday: true },
  { month: 1, day: 3, name: 'nowruzHoliday', isHoliday: true },
  { month: 1, day: 4, name: 'nowruzHoliday', isHoliday: true },
  { month: 1, day: 12, name: 'republicDay', isHoliday: true },
  { month: 1, day: 13, name: 'natureDay', isHoliday: true },
  { month: 1, day: 25, name: 'attar' },
  { month: 2, day: 1, name: 'saadi' },
  { month: 2, day: 10, name: 'persianGulf' },
  { month: 2, day: 12, name: 'teacherIran' },
  { month: 2, day: 25, name: 'ferdowsi' },
  { month: 2, day: 28, name: 'khayyam' },
  { month: 3, day: 14, name: 'khomeini', isHoliday: true },
  { month: 3, day: 15, name: 'khordad15', isHoliday: true },
  { month: 5, day: 17, name: 'journalist' },
  { month: 6, day: 1, name: 'doctor' },
  { month: 6, day: 5, name: 'pharmacist' },
  { month: 6, day: 27, name: 'poetry' },
  { month: 7, day: 8, name: 'rumi' },
  { month: 7, day: 20, name: 'hafez' },
  { month: 8, day: 7, name: 'cyrus' },
  { month: 9, day: 16, name: 'student' },
  { month: 9, day: 30, name: 'yalda' },
  { month: 11, day: 10, name: 'sadeh' },
  { month: 11, day: 22, name: 'revolution', isHoliday: true },
  { month: 12, day: 5, name: 'engineer' },
  { month: 12, day: 15, name: 'treePlanting' },
  { month: 12, day: 29, name: 'oil', isHoliday: true },
];

const international: ReadyMade[] = [
  { month: 1, day: 1, name: 'newYear' },
  { month: 2, day: 14, name: 'valentine' },
  { month: 3, day: 8, name: 'women' },
  { month: 4, day: 22, name: 'earth' },
  { month: 5, day: 1, name: 'workers' },
  { month: 6, day: 5, name: 'environment' },
  { month: 9, day: 21, name: 'peace' },
  { month: 10, day: 5, name: 'teachers' },
  { month: 10, day: 31, name: 'halloween' },
  { month: 11, day: 20, name: 'children' },
  { month: 12, day: 10, name: 'humanRights' },
  { month: 12, day: 25, name: 'christmas' },
  { month: 12, day: 31, name: 'newYearEve' },
];

export const readyMade: Record<CalendarId, ReadyMade[]> = { shamsi: iranian, gregorian: international };
