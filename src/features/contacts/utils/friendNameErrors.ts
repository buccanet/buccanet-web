/** What the person reads when adding by a friend name fails, from the relay's error code. */

import { contactsStrings as s } from '../constants/strings';

const BY_CODE: Record<string, string> = {
  handle_unknown: s.unknownName,
  rate_limited: s.tooManyNames,
};

export const claimErrorText = (cause: unknown): string => {
  const code = (cause as { code?: string } | null)?.code;
  if (code && BY_CODE[code]) {
    return BY_CODE[code];
  }
  return cause instanceof Error ? cause.message : String(cause);
};
