import { useRef, type KeyboardEvent } from 'react';

const STEP: Record<string, number> = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 };

/** The index a key moves the choice to, round the group, or null for a key that moves nothing. */
const nextIndex = (key: string, index: number, count: number, rtl: boolean): number | null => {
  if (key === 'Home') {
    return 0;
  }
  if (key === 'End') {
    return count - 1;
  }
  const horizontal = key === 'ArrowLeft' || key === 'ArrowRight';
  const step = (STEP[key] ?? 0) * (rtl && horizontal ? -1 : 1);
  return step ? (index + step + count) % count : null;
};

/**
 * The keyboard of a group of radios drawn by the app, as native radios behave: the group is one tab stop, on the
 * chosen item, and the arrow keys, Home and End move the choice and the focus together. In a right to left layout
 * Left moves to the next item, as it reads.
 */
export const useRovingRadio = (count: number, current: number, onChoose: (index: number) => void) => {
  const group = useRef<HTMLDivElement>(null);
  const focused = Math.max(0, current);
  const onKeyDown = (event: KeyboardEvent, index: number) => {
    const rtl = group.current ? getComputedStyle(group.current).direction === 'rtl' : false;
    const next = nextIndex(event.key, index, count, rtl);
    if (next === null) {
      return;
    }
    event.preventDefault();
    onChoose(next);
    group.current?.querySelectorAll<HTMLElement>('[role="radio"]')[next]?.focus();
  };
  const itemProps = (index: number) => ({
    tabIndex: index === focused ? 0 : -1,
    onKeyDown: (event: KeyboardEvent) => onKeyDown(event, index),
  });
  return { group, itemProps };
};
