import { useState, type FormEvent } from 'react';
import { Lock } from 'lucide-react';

import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { TextField } from '@/components/ui/TextField';

import { lockStrings as t } from '../constants/lockStrings';
import { markUnlocked } from '../hooks/useUnlocked';
import { checkPasscode } from '../utils/passcode';

/** In place of a locked room's messages until the person enters the passcode. */
export const UnlockScreen = ({ roomId }: { roomId: string }) => {
  const [passcode, setPasscode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    const right = await checkPasscode(passcode);
    setBusy(false);
    if (right) {
      markUnlocked(roomId);
    } else {
      setError(t.wrong);
      setPasscode('');
    }
  };
  return (
    <form onSubmit={(event) => void submit(event)} className="grid flex-1 place-items-center p-6">
      <div className="w-full max-w-sm space-y-4 text-center">
        <span className="mx-auto grid size-14 place-items-center rounded-full bg-raised text-accent-fg">
          <Icon icon={Lock} size="1.5rem" />
        </span>
        <h2 className="text-title font-semibold">{t.lockedTitle}</h2>
        <p className="text-label text-muted">{t.lockedBody}</p>
        <TextField
          id="unlock-passcode" label={t.passcode} type="password" autoComplete="current-password" autoFocus
          value={passcode} onChange={(event) => setPasscode(event.target.value)} className="text-center"
        />
        {error ? <p role="alert" className="text-label text-danger">{error}</p> : null}
        <Button type="submit" className="w-full" disabled={busy || passcode === ''}>{t.open}</Button>
      </div>
    </form>
  );
};
