import type { Choice } from '@/components/ui/ChoiceList';
import type { ReportReason } from '@/sdk/types';

import { reportStrings } from './strings';

/** The reasons in the order the dialog lists them. */
const ORDER: readonly ReportReason[] = ['spam', 'harassment', 'sexualContent', 'violence', 'illegalContent', 'other'];

/** The reasons a person picks from, each with its label in the page's language. */
export const REPORT_REASONS: readonly Choice<ReportReason>[] =
  ORDER.map((value) => ({ value, label: reportStrings.reasons[value] }));

/** The most the relay takes of the reporter's own words. */
export const DETAILS_MAX = 2000;
