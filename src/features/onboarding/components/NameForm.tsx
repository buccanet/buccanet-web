import { useState, type FormEvent } from 'react';

import { Button } from '@/components/ui/Button';
import { TERMS_URL } from '@/components/LegalLinks';
import { TextField } from '@/components/ui/TextField';
import { common } from '@/i18n/common';
import { useSession } from '@/sdk/useBuccanet';

import { onboardingStrings as t } from '../constants/strings';

/** The person picks a name, and their device is created with it in this browser. */
export const NameForm = () => {
  const session = useSession();
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    await session.createDevice(name.trim()).catch((cause: unknown) => {
      setError(cause instanceof Error ? cause.message : String(cause));
      setBusy(false);
    });
  };

  return (
    <form onSubmit={submit} className="space-y-4 rounded-sheet border border-line bg-surface p-6">
      <TextField
        id="name" label={t.nameLabel} required maxLength={60} autoFocus value={name}
        hint={t.nameHint} onChange={(event) => setName(event.target.value)}
      />
      {error ? <p role="alert" className="text-label text-danger">{error}</p> : null}
      <Button type="submit" className="w-full" disabled={busy || !name.trim()}>
        {busy ? t.creatingKeys : t.start}
      </Button>
      <p className="text-center text-caption text-muted">
        {t.termsBefore}
        <a
          className="text-fg underline hover:text-accent-fg active:text-muted" href={TERMS_URL}
          target="_blank" rel="noopener"
        >
          {common.terms}
        </a>
        {t.termsAfter}
      </p>
    </form>
  );
};
