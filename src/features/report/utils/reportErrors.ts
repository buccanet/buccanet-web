/** What the person reads when a report fails, from the relay's error code. */

const BY_CODE: Record<string, string> = {
  rate_limited: 'This device sent 10 reports in the last hour. Try again later.',
};

const FALLBACK = "That report didn't go through. Try again.";

export const reportErrorText = (cause: unknown): string => {
  const code = (cause as { code?: string } | null)?.code;
  return (code && BY_CODE[code]) || FALLBACK;
};
