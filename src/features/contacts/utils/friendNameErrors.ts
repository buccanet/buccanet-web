/** What the person reads when adding by a friend name fails, from the relay's error code. */

const BY_CODE: Record<string, string> = {
  handle_unknown: 'The relay holds no card under this name. A name works once and lasts 10 minutes. '
    + 'Ask your friend for a new one.',
  rate_limited: 'This device tried too many names. Try again later.',
};

export const claimErrorText = (cause: unknown): string => {
  const code = (cause as { code?: string } | null)?.code;
  if (code && BY_CODE[code]) {
    return BY_CODE[code];
  }
  return cause instanceof Error ? cause.message : String(cause);
};
