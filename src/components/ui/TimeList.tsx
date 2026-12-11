import { useEffect, useRef } from 'react';

import { locale } from '@/i18n/locale';

interface TimeListProps {
  /** Minutes after midnight. */
  value: number;
  onChange: (minutes: number) => void;
  label: string;
  /** Minutes between two choices. */
  step?: number;
}

const clock = new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit' });

const OPTION = 'h-10 w-full rounded-small px-3 text-start text-label tabular-nums';

/** The clock time of the given minutes after midnight, in the page's language. */
const labelOf = (minutes: number): string =>
  clock.format(new Date(2000, 0, 1, Math.floor(minutes / 60), minutes % 60));

/** The classes of one time, filled with the accent when it is the chosen one. */
const optionClass = (on: boolean): string => `${OPTION} ${on ? 'bg-accent text-on-accent' : 'hover:bg-raised'}`;

/** The times of a day in steps, drawn by the app as a list that opens on the chosen one. */
export const TimeList = ({ value, onChange, label, step = 15 }: TimeListProps) => {
  const list = useRef<HTMLDivElement>(null);
  const times = Array.from({ length: (24 * 60) / step }, (_, index) => index * step);
  useEffect(() => {
    list.current?.querySelector<HTMLElement>('[aria-selected="true"]')?.scrollIntoView({ block: 'center' });
  }, []);
  return (
    <div ref={list} role="listbox" aria-label={label} className="scroll-thin max-h-60 w-36 overflow-y-auto">
      {times.map((minutes) => (
        <button
          key={minutes}
          type="button"
          role="option"
          aria-selected={minutes === value}
          className={optionClass(minutes === value)}
          onClick={() => onChange(minutes)}
        >
          {labelOf(minutes)}
        </button>
      ))}
    </div>
  );
};
