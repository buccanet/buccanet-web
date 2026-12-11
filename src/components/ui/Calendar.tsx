import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

import { locale } from '@/i18n/locale';

import { IconButton } from './IconButton';

interface CalendarProps {
  /** The day chosen, at local midnight. */
  value: Date;
  onChange: (day: Date) => void;
  /** What the month buttons read as, in the page's language. */
  labels: { previous: string; next: string };
  /** The first and last days that can be chosen. */
  min?: Date;
  max?: Date;
}

const DAY_MS = 86_400_000;
const monthTitle = new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' });
const dayLabel = new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const weekdayShort = new Intl.DateTimeFormat(locale, { weekday: 'narrow' });

/** Monday first in French, Sunday first in English, as each language's calendars do. */
const FIRST_DAY = locale === 'fr' ? 1 : 0;

const sameDay = (a: Date, b: Date): boolean => a.toDateString() === b.toDateString();
const atMidnight = (day: Date): Date => new Date(day.getFullYear(), day.getMonth(), day.getDate());

/** The six weeks shown for a month, from the first day of the week that holds its first day. */
const weeksOf = (month: Date): Date[] => {
  const first = new Date(month.getFullYear(), month.getMonth(), 1);
  const back = (first.getDay() - FIRST_DAY + 7) % 7;
  return Array.from({ length: 42 }, (_, index) => new Date(first.getFullYear(), first.getMonth(), index - back + 1));
};

const KEY_STEPS: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };

const GRID = 'grid grid-cols-7 justify-items-center gap-1';

const dayClass = (chosen: boolean, inMonth: boolean): string => [
  'grid size-10 place-items-center rounded-full text-label tabular-nums transition disabled:opacity-30',
  chosen ? 'bg-accent font-semibold text-on-accent' : 'hover:bg-raised',
  inMonth || chosen ? '' : 'text-muted',
].join(' ');

interface GridProps {
  month: Date;
  value: Date;
  allowed: (day: Date) => boolean;
  choose: (day: Date) => void;
}

/** The days of a month by week; the arrow keys move the choice and the focus follows it. */
const MonthGrid = ({ month, value, allowed, choose }: GridProps) => {
  const grid = useRef<HTMLDivElement>(null);
  const days = useMemo(() => weeksOf(month), [month]);
  useEffect(() => {
    if (grid.current?.contains(document.activeElement)) {
      grid.current.querySelector<HTMLElement>('[aria-selected="true"]')?.focus();
    }
  }, [value, month]);
  const onKey = (event: KeyboardEvent) => {
    const step = KEY_STEPS[event.key];
    if (step) {
      event.preventDefault();
      choose(atMidnight(new Date(value.getTime() + step * DAY_MS + DAY_MS / 2)));
    }
  };
  return (
    <div ref={grid} role="grid" aria-label={monthTitle.format(month)} className={GRID} onKeyDown={onKey}>
      {days.slice(0, 7).map((day) => (
        <span key={`head-${day.getDay()}`} aria-hidden className="text-caption text-muted">
          {weekdayShort.format(day)}
        </span>
      ))}
      {days.map((day) => (
        <button
          key={day.toDateString()} type="button" role="gridcell" aria-selected={sameDay(day, value)}
          aria-label={dayLabel.format(day)} tabIndex={sameDay(day, value) ? 0 : -1} disabled={!allowed(day)}
          className={dayClass(sameDay(day, value), day.getMonth() === month.getMonth())} onClick={() => choose(day)}
        >
          {day.getDate()}
        </button>
      ))}
    </div>
  );
};

/** A month of days drawn by the app, moved with the arrow keys as a grid, in the page's language. */
export const Calendar = ({ value, onChange, labels, min, max }: CalendarProps) => {
  const [month, setMonth] = useState(() => new Date(value.getFullYear(), value.getMonth(), 1));
  const allowed = (day: Date) => (!min || day >= atMidnight(min)) && (!max || day <= max);
  const choose = (day: Date) => {
    if (allowed(day)) {
      onChange(day);
      setMonth(new Date(day.getFullYear(), day.getMonth(), 1));
    }
  };
  const shift = (by: number) => setMonth(new Date(month.getFullYear(), month.getMonth() + by, 1));
  return (
    <div className="space-y-2">
      <div className="flex items-center">
        <IconButton icon={ChevronLeft} label={labels.previous} onClick={() => shift(-1)} className="rtl:-scale-x-100" />
        <p aria-live="polite" className="flex-1 text-center text-body font-semibold capitalize">
          {monthTitle.format(month)}
        </p>
        <IconButton icon={ChevronRight} label={labels.next} onClick={() => shift(1)} className="rtl:-scale-x-100" />
      </div>
      <MonthGrid month={month} value={value} allowed={allowed} choose={choose} />
    </div>
  );
};
