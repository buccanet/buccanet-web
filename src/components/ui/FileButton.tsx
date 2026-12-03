import { useRef, type ChangeEvent } from 'react';

import { Button, type ButtonVariant } from './Button';

interface FileButtonProps {
  /** The file types offered, as for `accept`. */
  accept: string;
  onFile: (file: File) => void;
  variant?: ButtonVariant;
  disabled?: boolean;
  className?: string;
  children: string;
}

/** A button that opens the file chooser; the file input itself stays hidden. */
export const FileButton = ({ accept, onFile, variant = 'primary', disabled, className, children }: FileButtonProps) => {
  const input = useRef<HTMLInputElement>(null);
  const picked = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    // Cleared, so choosing the same file again fires a change.
    event.target.value = '';
    if (file) {
      onFile(file);
    }
  };
  return (
    <>
      <Button variant={variant} className={className} disabled={disabled} onClick={() => input.current?.click()}>
        {children}
      </Button>
      <input ref={input} type="file" accept={accept} hidden tabIndex={-1} onChange={picked} />
    </>
  );
};
