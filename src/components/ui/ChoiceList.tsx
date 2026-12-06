import { useId, useRef, type KeyboardEvent } from 'react';

export interface Choice<T extends string> {
  value: T;
  label: string;
}

interface ChoiceListProps<T extends string> {
  label: string;
  choices: readonly Choice<T>[];
  /** The choice made, or null before the person picks one. */
  value: T | null;
  onChange: (value: T) => void;
}

const STEP: Record<string, number> = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 };

/** The index an arrow key moves the choice to, round the list, or null for any other key. */
const nextIndex = (key: string, index: number, count: number): number | null => {
  const step = STEP[key];
  return step ? (index + step + count) % count : null;
};

const markClass = (checked: boolean): string =>
  `size-4 shrink-0 rounded-full border-chalk-2 ${checked ? 'border-[5px] border-signal' : 'border'}`;

const optionClass = (checked: boolean): string => [
  'flex h-10 items-center gap-2.5 rounded-xl border px-3 text-left text-sm transition',
  checked ? 'border-signal bg-signal/10 text-chalk' : 'border-line text-chalk-2 hover:border-chalk-2 hover:text-chalk',
].join(' ');

/** One choice among a few, drawn by the app as a radio group: the arrow keys move the choice, as native radios do. */
export const ChoiceList = <T extends string>({ label, choices, value, onChange }: ChoiceListProps<T>) => {
  const labelId = useId();
  const group = useRef<HTMLDivElement>(null);
  const current = Math.max(0, choices.findIndex((choice) => choice.value === value));
  const move = (event: KeyboardEvent, index: number) => {
    const next = nextIndex(event.key, index, choices.length);
    const choice = next === null ? undefined : choices[next];
    if (next === null || !choice) {
      return;
    }
    event.preventDefault();
    onChange(choice.value);
    group.current?.querySelectorAll<HTMLButtonElement>('[role="radio"]')[next]?.focus();
  };
  return (
    <div className="space-y-1.5">
      <p id={labelId} className="text-sm font-medium">{label}</p>
      <div ref={group} role="radiogroup" aria-labelledby={labelId} className="grid gap-1.5 sm:grid-cols-2">
        {choices.map((choice, index) => {
          const checked = choice.value === value;
          return (
            <button
              key={choice.value} type="button" role="radio" aria-checked={checked} tabIndex={index === current ? 0 : -1}
              className={optionClass(checked)} onClick={() => onChange(choice.value)}
              onKeyDown={(event) => move(event, index)}
            >
              <span aria-hidden className={markClass(checked)} />
              {choice.label}
            </button>
          );
        })}
      </div>
    </div>
  );
};
