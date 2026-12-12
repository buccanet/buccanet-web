import { useEffect, useState } from 'react';

import type { PollView } from '@/sdk/roomTypes';

/** How often the time left is told again. */
const TICK_MS = 30_000;

/**
 * A poll as it stands now: closed once its deadline passed, even before the core says so, with the time the page
 * last looked, which moves every 30 seconds and once more at the deadline.
 */
export const useDeadline = (poll: PollView): { poll: PollView; now: number } => {
  const [now, setNow] = useState(Date.now);
  const deadline = poll.closesAtMs ?? null;
  useEffect(() => {
    if (deadline === null || poll.closed) {
      return undefined;
    }
    const tick = window.setInterval(() => setNow(Date.now()), TICK_MS);
    const end = window.setTimeout(() => setNow(Date.now()), Math.max(0, deadline - Date.now()));
    return () => {
      window.clearInterval(tick);
      window.clearTimeout(end);
    };
  }, [deadline, poll.closed]);
  const closed = poll.closed || (deadline !== null && now >= deadline);
  return { poll: closed === poll.closed ? poll : { ...poll, closed }, now };
};
