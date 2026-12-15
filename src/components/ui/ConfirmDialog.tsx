import { useState, type ReactNode } from 'react';

import { common } from '@/i18n/common';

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
  /** The action waits for a choice the dialog asks for, such as who takes a role. */
  disabled?: boolean;
}

const messageOf = (cause: unknown): string => (cause instanceof Error ? cause.message : String(cause));

/** The app's confirmation: a modal that says what the action does, with Cancel and the action. */
export const ConfirmDialog = (props: ConfirmDialogProps) => {
  const { title, children, confirmLabel, variant = 'primary', onConfirm, onClose, disabled = false } = props;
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
      <div className="space-y-2 text-label leading-relaxed text-muted">{children}</div>
      {error ? <p role="alert" className="text-label text-danger">{error}</p> : null}
      <div className="flex justify-end gap-2">
        <Button variant="ghost" disabled={busy} onClick={onClose}>{common.cancel}</Button>
        <Button variant={variant} disabled={busy || disabled} onClick={() => void confirm()}>{confirmLabel}</Button>
      </div>
    </Modal>
  );
};
