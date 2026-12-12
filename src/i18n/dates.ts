/** Dates and times as the page's language writes them, in the browser's time zone. */

import { common } from './common';
import { locale } from './locale';

const DAY_MS = 86_400_000;

const clock = new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit' });
const weekdayShort = new Intl.DateTimeFormat(locale, { weekday: 'short' });
const weekdayLong = new Intl.DateTimeFormat(locale, { weekday: 'long' });
const shortDate = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short' });
const shortDateYear = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', year: 'numeric' });
const longDate = new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long' });
const longDateYear = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', year: 'numeric' });

const capitalised = (text: string): string => text.charAt(0).toLocaleUpperCase(locale) + text.slice(1);

/** Midnight of the local day that holds `date`. */
export const startOfDay = (date: Date): Date => new Date(date.getFullYear(), date.getMonth(), date.getDate());

/** Whole local days from `date` to `now`: 0 the same day, 1 the day before. */
export const daysBefore = (date: Date, now: Date): number =>
  Math.round((startOfDay(now).getTime() - startOfDay(date).getTime()) / DAY_MS);

/** The time of day, such as `14:32`. */
export const formatClock = (date: Date): string => clock.format(date);

/** A room's last activity in the list: the time today, `Yesterday`, the weekday within a week, then a short date. */
export const formatListTime = (date: Date, now: Date): string => {
  const days = daysBefore(date, now);
  if (days <= 0) {
    return formatClock(date);
  }
  if (days === 1) {
    return common.yesterday;
  }
  if (days < 7) {
    return capitalised(weekdayShort.format(date));
  }
  return (date.getFullYear() === now.getFullYear() ? shortDate : shortDateYear).format(date);
};

/** The label of a day in a conversation: `Today`, `Yesterday`, the weekday within a week, then the date. */
export const formatDayLabel = (date: Date, now: Date): string => {
  const days = daysBefore(date, now);
  if (days <= 0) {
    return common.today;
  }
  if (days === 1) {
    return common.yesterday;
  }
  if (days < 7) {
    return capitalised(weekdayLong.format(date));
  }
  return capitalised((date.getFullYear() === now.getFullYear() ? longDate : longDateYear).format(date));
};

/** Milliseconds from `now` to the next local midnight. */
export const untilMidnight = (now: Date): number =>
  startOfDay(new Date(now.getTime() + DAY_MS)).getTime() - now.getTime();

const DAY_SECS = 86_400;

/** A length of time in whole days past one day, else in hours, such as `24 hours`, `7 days` or `90 days`. */
export const formatSpan = (secs: number): string => {
  const days = secs / DAY_SECS;
  const inDays = Number.isInteger(days) && days > 1;
  const [value, unit] = inDays ? [days, 'day'] : [Math.round(secs / 3600), 'hour'];
  return new Intl.NumberFormat(locale, { style: 'unit', unit, unitDisplay: 'long' }).format(value);
};

/** A moment as a list of events shows it: its time today, else its short date and time, such as `12 Dec, 14:32`. */
export const formatMoment = (date: Date, now: Date): string =>
  (daysBefore(date, now) === 0 ? clock.format(date) : `${shortDate.format(date)}, ${clock.format(date)}`);

const relative = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' });
const RELATIVE_STEPS: [Intl.RelativeTimeFormatUnit, number][] = [
  ['day', 86_400_000], ['hour', 3_600_000], ['minute', 60_000],
];

/** How far a moment lies from now in the largest whole unit, such as `in 3 hours` or `in 2 days`. */
export const formatFromNow = (ms: number, now: number): string => {
  const span = ms - now;
  const [unit, size] = RELATIVE_STEPS.find(([, length]) => Math.abs(span) >= length) ?? ['minute', 60_000];
  return relative.format(Math.round(span / size), unit);
};
