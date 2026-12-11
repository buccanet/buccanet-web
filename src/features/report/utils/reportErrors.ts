/** What the person reads when a report fails, from the relay's error code. */

import { reportStrings as s } from '../constants/strings';

const BY_CODE: Record<string, string> = {
  rate_limited: s.rateLimited,
};

export const reportErrorText = (cause: unknown): string => {
  const code = (cause as { code?: string } | null)?.code;
  return (code && BY_CODE[code]) || s.failed;
};
