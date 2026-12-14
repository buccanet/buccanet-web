import type { ButtonHTMLAttributes, Ref } from 'react';
import type { LucideIcon } from 'lucide-react';

import { Icon } from './Icon';
import { ariaShortcut, shortcutLabel, type Shortcut } from './shortcuts';

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  icon: LucideIcon;
  /** What the button does, read by screen readers and shown as its tooltip. */
  label: string;
  /** Marks a button whose state is on, such as an open menu's trigger. */
  active?: boolean;
  /** The keyboard shortcut that does the same, named in the tooltip. */
  shortcut?: Shortcut;
  ref?: Ref<HTMLButtonElement>;
}

const BASE = 'grid size-11 shrink-0 place-items-center rounded-full text-muted transition hover:bg-raised '
  + 'hover:text-fg active:bg-line disabled:pointer-events-none disabled:opacity-40';

/** A 44 px target around a 20 px icon: the touch lands on it without aiming at the drawing. */
export const IconButton = ({
  icon, label, active = false, className = '', type = 'button', ref, shortcut, ...props
}: IconButtonProps) => (
  <button
    ref={ref} type={type} aria-label={label} title={shortcut ? `${label} (${shortcutLabel(shortcut)})` : label}
    aria-keyshortcuts={shortcut ? ariaShortcut(shortcut) : undefined}
    className={`${BASE} ${active ? 'bg-raised text-fg' : ''} ${className}`} {...props}
  >
    <Icon icon={icon} />
  </button>
);
