import { useEffect, useState } from 'react';

import { untilMidnight } from './dates';

/**
 * The current date, renewed at each local midnight, so labels such as `Yesterday` move on without a reload. The timer
 * fires once a day; it does not poll.
 */
export const useToday = (): Date => {
  const [today, setToday] = useState(() => new Date());
  useEffect(() => {
    const timer = window.setTimeout(() => setToday(new Date()), untilMidnight(new Date()) + 1000);
    return () => window.clearTimeout(timer);
  }, [today]);
  return today;
};
