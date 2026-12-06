import type { ReportReason } from '@/sdk/types';

/** The reasons a person picks from, in the order the dialog lists them. */
export const REPORT_REASONS: readonly { value: ReportReason; label: string }[] = [
  { value: 'spam', label: 'Spam' },
  { value: 'harassment', label: 'Harassment' },
  { value: 'sexualContent', label: 'Sexual content' },
  { value: 'violence', label: 'Violence' },
  { value: 'illegalContent', label: 'Illegal content' },
  { value: 'other', label: 'Something else' },
];

/** The most the relay takes of the reporter's own words. */
export const DETAILS_MAX = 2000;
