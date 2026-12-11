import { useRef, useState } from 'react';
import { CalendarDays, Clock, type LucideIcon } from 'lucide-react';

import { locale } from '@/i18n/locale';

import { Calendar } from './Calendar';
import { Icon } from './Icon';
import { Popover } from './Popover';
import { TimeList } from './TimeList';

/** The words of the pickers, in the page's language. */
interface DateTimeLabels {
  date: string;
  time: string;
  previous: string;
  next: string;
}

interface DateTimeFieldProps {
  label: string;
  value: Date;
  onChange: (value: Date) => void;
  /** The words of the pickers, in the page's language. */
  labels: DateTimeLabels;
  min?: Date;
}

type Picker = 'date' | 'time';

interface OpenPicker {
  which: Picker;
  anchor: DOMRect;
}

const dayFormat = new Intl.DateTimeFormat(locale, {
  weekday: 'short', day: 'numeric', month: 'short', year: 'numeric',
});
const timeFormat = new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit' });

const FIELD = 'inline-flex h-11 items-center gap-2 rounded-control border border-line bg-surface px-3 text-label '
  + 'hover:border-muted';

/** The value moved to the given day, keeping its time. */
const withDay = (value: Date, day: Date): Date =>
  new Date(day.getFullYear(), day.getMonth(), day.getDate(), value.getHours(), value.getMinutes());

/** The value moved to the given minutes after midnight, keeping its day. */
const withMinutes = (value: Date, minutes: number): Date =>
  new Date(value.getFullYear(), value.getMonth(), value.getDate(), Math.floor(minutes / 60), minutes % 60);

/** The minutes after midnight of the value, rounded down to its quarter hour. */
const quarterOf = (value: Date): number => value.getHours() * 60 + value.getMinutes() - (value.getMinutes() % 15);

interface FieldButtonProps {
  icon: LucideIcon;
  label: string;
  text: string;
  onOpen: (anchor: DOMRect) => void;
}

/** A button showing one part of the value, which opens its picker beside itself. */
const FieldButton = ({ icon, label, text, onOpen }: FieldButtonProps) => {
  const button = useRef<HTMLButtonElement>(null);
  const open = () => {
    if (button.current) {
      onOpen(button.current.getBoundingClientRect());
    }
  };
  return (
    <button ref={button} type="button" className={FIELD} aria-label={`${label}, ${text}`} onClick={open}>
      <Icon icon={icon} size="1rem" className="text-muted" />{text}
    </button>
  );
};

interface PickerPanelProps {
  which: Picker;
  value: Date;
  labels: DateTimeLabels;
  min?: Date;
  onPick: (value: Date) => void;
}

/** The calendar or the list of times, each giving back the value with its chosen part changed. */
const PickerPanel = ({ which, value, labels, min, onPick }: PickerPanelProps) => {
  if (which === 'date') {
    return (
      <div className="w-80 p-2">
        <Calendar value={value} min={min} labels={labels} onChange={(day) => onPick(withDay(value, day))} />
      </div>
    );
  }
  return (
    <TimeList
      label={labels.time}
      value={quarterOf(value)}
      onChange={(minutes) => onPick(withMinutes(value, minutes))}
    />
  );
};

/** A date and a time, each opening the app's own picker beside it. */
export const DateTimeField = ({ label, value, onChange, labels, min }: DateTimeFieldProps) => {
  const [open, setOpen] = useState<OpenPicker | null>(null);
  const pick = (next: Date) => {
    onChange(next);
    setOpen(null);
  };
  return (
    <fieldset className="space-y-2">
      <legend className="text-label font-medium">{label}</legend>
      <div className="flex flex-wrap gap-2">
        <FieldButton
          icon={CalendarDays}
          label={labels.date}
          text={dayFormat.format(value)}
          onOpen={(anchor) => setOpen({ which: 'date', anchor })}
        />
        <FieldButton
          icon={Clock}
          label={labels.time}
          text={timeFormat.format(value)}
          onOpen={(anchor) => setOpen({ which: 'time', anchor })}
        />
      </div>
      {open ? (
        <Popover
          anchor={open.anchor}
          label={open.which === 'date' ? labels.date : labels.time}
          onClose={() => setOpen(null)}
        >
          <PickerPanel which={open.which} value={value} labels={labels} min={min} onPick={pick} />
        </Popover>
      ) : null}
    </fieldset>
  );
};
