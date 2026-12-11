/** An event's times in the person's own time zone. */

import { locale } from '@/i18n/locale';
import type { EventInfo } from '@/sdk/roomTypes';

const startFormat = new Intl.DateTimeFormat(locale, {
  weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', timeZoneName: 'short',
});
const sameDayEnd = new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit' });
const otherDayEnd = new Intl.DateTimeFormat(locale, {
  weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
});

/** When an event happens, such as `Friday 12 December, 18:00 CET to 20:00`. */
export const eventWhen = (info: EventInfo): string => {
  const start = new Date(info.startsAt);
  if (!info.endsAt) {
    return startFormat.format(start);
  }
  const end = new Date(info.endsAt);
  const endText = end.toDateString() === start.toDateString() ? sameDayEnd.format(end) : otherDayEnd.format(end);
  return `${startFormat.format(start)} → ${endText}`;
};
