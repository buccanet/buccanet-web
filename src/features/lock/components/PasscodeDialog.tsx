import { useState, type FormEvent } from 'react';

import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { TextField } from '@/components/ui/TextField';
import { common } from '@/i18n/common';

import { lockStrings as t } from '../constants/lockStrings';
import { PASSCODE_MIN, setPasscode } from '../utils/passcode';

interface PasscodeDialogProps {
  /** Runs once the passcode is kept, such as locking the room that asked for it. */
  onSet: () => void;
  onClose: () => void;
}

const problemOf = (passcode: string, again: string): string | null => {
  if (passcode.length < PASSCODE_MIN) {
    return t.tooShort(PASSCODE_MIN);
  }
  return passcode === again ? null : t.mismatch;
};

/** Chooses the passcode that opens locked rooms, the first time a room is locked in this browser. */
export const PasscodeDialog = ({ onSet, onClose }: PasscodeDialogProps) => {
  const [passcode, setValue] = useState('');
  const [again, setAgain] = useState('');
  const [error, setError] = useState<string | null>(null);
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const problem = problemOf(passcode, again);
    setError(problem);
    if (!problem) {
      await setPasscode(passcode);
      onSet();
      onClose();
    }
  };
  return (
    <Modal title={t.setTitle} onClose={onClose}>
      <form onSubmit={(event) => void submit(event)} className="space-y-4">
        <p className="text-label text-muted">{t.setBody}</p>
        <TextField
          id="new-passcode" label={t.passcode} type="password" autoComplete="new-password" autoFocus value={passcode}
          onChange={(event) => setValue(event.target.value)}
        />
        <TextField
          id="new-passcode-again" label={t.confirm} type="password" autoComplete="new-password" value={again}
          onChange={(event) => setAgain(event.target.value)}
        />
        {error ? <p role="alert" className="text-label text-danger">{error}</p> : null}
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>{common.cancel}</Button>
          <Button type="submit">{t.setAndLock}</Button>
        </div>
      </form>
    </Modal>
  );
};
