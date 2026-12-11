import type { TextareaHTMLAttributes } from 'react';

interface TextAreaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: string;
  hint?: string;
}

export const TextArea = ({ label, hint, id, className = '', ...props }: TextAreaProps) => (
  <label htmlFor={id} className="block space-y-2">
    <span className="text-label font-medium">{label}</span>
    <textarea
      id={id}
      className={`w-full resize-y rounded-control border border-line bg-surface px-4 py-3 text-body outline-none placeholder:text-muted/60 focus:border-accent-fg ${className}`}
      {...props}
    />
    {hint ? <span className="block text-caption text-muted">{hint}</span> : null}
  </label>
);
