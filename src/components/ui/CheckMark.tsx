import { Check } from 'lucide-react';

import { Icon } from './Icon';

interface CheckMarkProps {
  on: boolean;
  /** Round for picking messages, square for ticking items of a list. */
  shape?: 'round' | 'square';
}

/** The drawn mark of a chosen item, beside a control that carries its checked state for screen readers. */
export const CheckMark = ({ on, shape = 'square' }: CheckMarkProps) => (
  <span
    aria-hidden
    className={[
      'grid size-5 shrink-0 place-items-center border-2', shape === 'round' ? 'rounded-full' : 'rounded-small',
      on ? 'border-accent bg-accent text-on-accent' : 'border-muted',
    ].join(' ')}
  >
    {on ? <Icon icon={Check} size="0.75rem" /> : null}
  </span>
);
