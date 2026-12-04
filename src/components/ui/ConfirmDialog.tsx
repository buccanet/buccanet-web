import { useState, type ReactNode } from 'react';

import { Button, type ButtonVariant } from './Button';
import { Modal } from './Modal';

interface ConfirmDialogProps {
  title: string;
  children: ReactNode;
  confirmLabel: string;
  /** `danger` for an action that takes something away from the person. */
  variant?: ButtonVariant;
  /** The action; the dialog stays open while it runs and shows its error when it fails. */
  onConfirm: () => Promise<unknown>;
  /** Closes the dialog: on Cancel, and once the action succeeded. */
  onClose: () => void;
}

const messageOf = (cause: unknown): string => (cause instanceof Error ? cause.message : String(cause));

/** The app's confirmation: a modal that says what the action does, with Cancel and the action. */
export const ConfirmDialog = (props: ConfirmDialogProps) => {
  const { title, children, confirmLabel, variant = 'primary', onConfirm, onClose } = props;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const confirm = async () => {
    setBusy(true);
    setError(null);
    await onConfirm().then(onClose, (cause: unknown) => {
      setError(messageOf(cause));
      setBusy(false);
    });
  };
  return (
    <Modal title={title} onClose={onClose}>
      <div className="space-y-2 text-sm leading-relaxed text-chalk-2">{children}</div>
      {error ? <p role="alert" className="text-sm text-danger">{error}</p> : null}
      <div className="flex justify-end gap-2">
        <Button variant="ghost" disabled={busy} onClick={onClose}>Cancel</Button>
        <Button variant={variant} disabled={busy} onClick={() => void confirm()}>{confirmLabel}</Button>
      </div>
    </Modal>
  );
};
