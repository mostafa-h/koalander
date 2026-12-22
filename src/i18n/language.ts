import type { CalendarId, LanguageId } from '@/types/settings';

import { en, type Messages } from './en';
import { fa } from './fa';

export interface Language {
  id: LanguageId;
  isRTL: boolean;
  t: Messages;
  /** Rewrites the digits in a number or text in the language's own digits. */
  digits: (value: number | string) => string;
  months: Record<CalendarId, readonly string[]>;
  shortMonths: Record<CalendarId, readonly string[]>;
  /** Sunday first. */
  weekdays: readonly string[];
  shortWeekdays: readonly string[];
  narrowWeekdays: readonly string[];
  /** Between a weekday and its date. */
  weekdaySeparator: string;
  listSeparator: string;
  am: string;
  pm: string;
}

export const english: Language = {
  id: 'en',
  isRTL: false,
  t: en,
  digits: String,
  months: {
    gregorian: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
    shamsi: ['Farvardin', 'Ordibehesht', 'Khordad', 'Tir', 'Mordad', 'Shahrivar', 'Mehr', 'Aban', 'Azar', 'Dey', 'Bahman', 'Esfand'],
  },
  shortMonths: {
    gregorian: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
    shamsi: ['Far', 'Ord', 'Kho', 'Tir', 'Mor', 'Sha', 'Meh', 'Aba', 'Aza', 'Dey', 'Bah', 'Esf'],
  },
  weekdays: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
  shortWeekdays: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
  narrowWeekdays: ['S', 'M', 'T', 'W', 'T', 'F', 'S'],
  weekdaySeparator: ', ',
  listSeparator: ', ',
  am: 'AM',
  pm: 'PM',
};

// Persian does not shorten month and weekday names.
const persianMonths = {
  gregorian: ['ژانویه', 'فوریه', 'مارس', 'آوریل', 'مه', 'ژوئن', 'ژوئیه', 'اوت', 'سپتامبر', 'اکتبر', 'نوامبر', 'دسامبر'],
  shamsi: ['فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور', 'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'],
};
const persianWeekdays = ['یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنجشنبه', 'جمعه', 'شنبه'];

export const persian: Language = {
  id: 'fa',
  isRTL: true,
  t: fa,
  digits: (value) => String(value).replace(/\d/g, (digit) => '۰۱۲۳۴۵۶۷۸۹'.charAt(Number(digit))),
  months: persianMonths,
  shortMonths: persianMonths,
  weekdays: persianWeekdays,
  shortWeekdays: persianWeekdays,
  narrowWeekdays: ['ی', 'د', 'س', 'چ', 'پ', 'ج', 'ش'],
  weekdaySeparator: ' ',
  listSeparator: '، ',
  am: 'ق.ظ',
  pm: 'ب.ظ',
};

export const languages: Record<LanguageId, Language> = { en: english, fa: persian };

/** Rewrites Persian and Arabic digits as 0 to 9, for reading what people type. */
export const toLatinDigits = (text: string): string =>
  text.replace(/[۰-۹٠-٩]/g, (digit) => String(digit.charCodeAt(0) & 0xf));
