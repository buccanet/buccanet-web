/** Sizes and lengths of attachments as the page's language writes them. */

import { locale } from '@/i18n/locale';

const UNITS = ['byte', 'kilobyte', 'megabyte'] as const;

/** A file size such as `840 kB` or `3.2 MB`. */
export const formatSize = (bytes: number): string => {
  const step = Math.min(UNITS.length - 1, Math.floor(Math.log(Math.max(bytes, 1)) / Math.log(1000)));
  const value = bytes / 1000 ** step;
  return new Intl.NumberFormat(locale, {
    style: 'unit', unit: UNITS[step], unitDisplay: 'narrow', maximumFractionDigits: value < 10 && step > 0 ? 1 : 0,
  }).format(value);
};

/** A length such as `0:07` or `12:40`. */
export const formatDuration = (ms: number): string => {
  const seconds = Math.max(0, Math.round(ms / 1000));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
};
