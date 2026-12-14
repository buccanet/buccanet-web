import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Check, LoaderCircle, TriangleAlert } from 'lucide-react';

import { Icon } from './Icon';
import type { ControlState } from './useControlState';

export type ButtonVariant = 'primary' | 'ghost' | 'outline' | 'danger';

/** Heights from a dialog's main action down to a row's inline actions. */
export type ButtonSize = 'regular' | 'compact' | 'small' | 'tiny' | 'icon';

const VARIANTS: Record<ButtonVariant, string> = {
  primary: 'bg-accent text-on-accent font-semibold hover:brightness-105 active:brightness-90',
  ghost: 'text-muted hover:text-fg hover:bg-raised active:bg-line',
  outline: 'border border-line text-fg hover:border-muted active:bg-raised',
  danger: 'border border-danger/50 text-danger hover:bg-danger/10 active:bg-danger/20',
};

const SIZES: Record<ButtonSize, string> = {
  regular: 'h-10 rounded-control px-4 text-label',
  compact: 'h-9 rounded-control px-4 text-label',
  small: 'h-8 rounded-small px-3 text-label',
  tiny: 'h-7 rounded-small px-2 text-caption',
  /** A round 44 px button around one icon, such as Send. */
  icon: 'size-11 rounded-full text-label',
};

/**
 * Pressed states answer on contact; a disabled button keeps its shape, faded, and takes no press. A running one
 * keeps its colors, shows a spinner and takes no press; a done one rings in the success color with a check, a
 * failed one in the danger color with a warning, and shakes once.
 */
const BASE = 'tap-zone inline-flex items-center justify-center gap-2 transition disabled:pointer-events-none '
  + 'disabled:opacity-40 data-[state=busy]:pointer-events-none data-[state=success]:ring-2 '
  + 'data-[state=success]:ring-success data-[state=error]:ring-2 data-[state=error]:ring-danger '
  + 'data-[state=error]:shake';

const MARKS: Record<ControlState, ReactNode> = {
  idle: null,
  busy: <Icon icon={LoaderCircle} className="animate-spin" />,
  success: <Icon icon={Check} className="text-success" />,
  error: <Icon icon={TriangleAlert} className="text-danger" />,
};

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Where the task the button runs stands, from `useControlState`. */
  state?: ControlState;
}

/** The app's button. Height, padding and type size come from `size`, so `className` only places it. */
export const Button = ({
  variant = 'primary', size = 'regular', className = '', type = 'button', state = 'idle', children, ...props
}: ButtonProps) => (
  <button
    type={type} data-state={state} aria-busy={state === 'busy'}
    className={`${BASE} ${SIZES[size]} ${VARIANTS[variant]} ${className}`}
    {...props}
  >
    {MARKS[state]}
    {children}
  </button>
);
