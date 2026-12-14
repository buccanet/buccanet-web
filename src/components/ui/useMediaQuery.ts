import { useSyncExternalStore } from 'react';

/** Whether a media query matches now, followed as the window or the device changes. */
export const useMediaQuery = (query: string): boolean => useSyncExternalStore(
  (changed) => {
    const list = window.matchMedia(query);
    list.addEventListener('change', changed);
    return () => list.removeEventListener('change', changed);
  },
  () => window.matchMedia(query).matches,
);
