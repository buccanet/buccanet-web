import { useSyncExternalStore } from 'react';

/** The locked rooms opened with the passcode since the page loaded; a reload locks them again. */
const opened = new Set<string>();
const listeners = new Set<() => void>();
let version = 0;

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const markUnlocked = (roomId: string): void => {
  opened.add(roomId);
  version += 1;
  listeners.forEach((listener) => listener());
};

/** Whether a locked room was opened in this page. */
export const useUnlocked = (roomId: string): boolean => {
  useSyncExternalStore(subscribe, () => version);
  return opened.has(roomId);
};
