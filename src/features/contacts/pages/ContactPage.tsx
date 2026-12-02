import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router';

import { Button } from '@/components/ui/Button';
import { useSession } from '@/sdk/useBuccanet';

import { addContactLink } from '../actions';

/** A contact link: the person's card rides in the fragment, which the browser never sends. */
export const ContactPage = () => {
  const session = useSession();
  const navigate = useNavigate();
  const link = `${window.location.origin}/contact${useLocation().hash}`;
  const [error, setError] = useState<string | null>(null);
  const add = async () => {
    setError(null);
    await addContactLink(session, link).then(
      () => navigate('/'),
      (cause: unknown) => setError(cause instanceof Error ? cause.message : String(cause)),
    );
  };
  return (
    <main className="grid min-h-full place-items-center p-6">
      <div className="w-full max-w-md space-y-5 rounded-[var(--radius)] border border-line bg-ink-2 p-6">
        <p className="font-mono text-sm text-signal">buccanet contact</p>
        <h1 className="text-2xl font-semibold">Add this person to your contacts</h1>
        <p className="text-chalk-2">You can then message them, and their invitations open without asking.</p>
        {error ? <p role="alert" className="text-danger">{error}</p> : null}
        <Button className="w-full" onClick={() => void add()}>Add contact</Button>
      </div>
    </main>
  );
};
