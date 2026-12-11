import type { InputHTMLAttributes } from 'react';

interface TextFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  hint?: string;
}

export const TextField = ({ label, hint, id, className = '', ...props }: TextFieldProps) => (
  <label htmlFor={id} className="block space-y-2">
    <span className="text-label font-medium">{label}</span>
    <input
      id={id}
      className={`h-11 w-full rounded-control border border-line bg-surface px-4 text-body outline-none placeholder:text-muted/60 focus:border-accent-fg ${className}`}
      {...props}
    />
    {hint ? <span className="block text-caption text-muted">{hint}</span> : null}
  </label>
);
