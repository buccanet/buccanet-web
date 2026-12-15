import { useId } from 'react';

import { useRovingRadio } from './useRovingRadio';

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
  /** Shows the choice made without letting the person change it. */
  disabled?: boolean;
}

const MARK = 'size-4 shrink-0 rounded-full border-muted';
const MARK_ON = 'border-4 border-accent-fg';
/** At least 40 px high, 44 on a touch screen, and taller when a long label wraps. */
const OPTION = 'flex min-h-10 pointer-coarse:min-h-11 items-center gap-3 rounded-control border px-3 py-2 '
  + 'text-start text-label leading-snug transition';
const OPTION_ON = 'border-accent-fg bg-accent/10 text-fg';
const OPTION_OFF = 'border-line text-muted enabled:hover:border-muted enabled:hover:text-fg '
  + 'disabled:opacity-60';

/** One choice among a few, drawn by the app as a radio group: the arrow keys move the choice, as native radios do. */
export const ChoiceList = <T extends string>(props: ChoiceListProps<T>) => {
  const { label, choices, value, onChange, disabled = false } = props;
  const labelId = useId();
  const current = choices.findIndex((choice) => choice.value === value);
  const { group, itemProps } = useRovingRadio(choices.length, current, (index) => {
    const choice = choices[index];
    if (choice) {
      onChange(choice.value);
    }
  });
  return (
    <div className="space-y-2">
      <p id={labelId} className="text-label font-medium">{label}</p>
      <div ref={group} role="radiogroup" aria-labelledby={labelId} className="grid gap-2 sm:grid-cols-2">
        {choices.map((choice, index) => {
          const checked = choice.value === value;
          return (
            <button
              key={choice.value} type="button" role="radio" aria-checked={checked} {...itemProps(index)}
              disabled={disabled}
              className={`${OPTION} ${checked ? OPTION_ON : OPTION_OFF}`} onClick={() => onChange(choice.value)}
            >
              <span aria-hidden className={`${MARK} ${checked ? MARK_ON : 'border'}`} />
              {choice.label}
            </button>
          );
        })}
      </div>
    </div>
  );
};
