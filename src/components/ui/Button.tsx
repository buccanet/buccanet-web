import type { ButtonHTMLAttributes } from 'react';

export type ButtonVariant = 'primary' | 'ghost' | 'outline' | 'danger';

/** Heights from a dialog's main action down to a row's inline actions. */
export type ButtonSize = 'regular' | 'compact' | 'small' | 'tiny';

const VARIANTS: Record<ButtonVariant, string> = {
  primary: 'bg-signal text-signal-ink hover:brightness-110 font-semibold',
  ghost: 'text-chalk-2 hover:text-chalk hover:bg-ink-3',
  outline: 'border border-line text-chalk hover:border-chalk-2',
  danger: 'border border-danger/50 text-danger hover:bg-danger/10',
};

const SIZES: Record<ButtonSize, string> = {
  regular: 'h-10 rounded-xl px-4 text-sm',
  compact: 'h-9 rounded-xl px-4 text-sm',
  small: 'h-8 rounded-lg px-3 text-sm',
  tiny: 'h-7 rounded-lg px-2 text-[11px]',
};

const BASE = 'inline-flex items-center justify-center gap-2 transition disabled:opacity-40';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

/** The app's button. Height, padding and type size come from `size`, so `className` only places it. */
export const Button = ({
  variant = 'primary', size = 'regular', className = '', type = 'button', ...props
}: ButtonProps) => (
  <button
    type={type}
    className={`${BASE} ${SIZES[size]} ${VARIANTS[variant]} ${className}`}
    {...props}
  />
);
