import type { InputHTMLAttributes, Ref } from 'react';
import { Search } from 'lucide-react';

import { Icon } from './Icon';

interface SearchFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'type'> {
  /** What it searches, read by screen readers and shown while empty. */
  label: string;
  value: string;
  onChange: (value: string) => void;
  ref?: Ref<HTMLInputElement>;
}

const FIELD = 'h-10 pointer-coarse:h-11 w-full rounded-control border border-line bg-canvas ps-9 pe-3 text-label '
  + 'outline-none placeholder:text-muted focus:border-accent-fg';

const GLASS = 'pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-muted';

/** A search field with its magnifier, which filters as the person types. */
export const SearchField = ({ label, value, onChange, className = '', ref, ...props }: SearchFieldProps) => (
  <div className={className}>
    <div className="relative">
      <Icon icon={Search} size="1rem" className={GLASS} />
      <input
        ref={ref} type="search" value={value} aria-label={label} placeholder={label} className={FIELD}
        onChange={(event) => onChange(event.target.value)} {...props}
      />
    </div>
  </div>
);
