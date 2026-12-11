import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router';

import { Button } from '@/components/ui/Button';
import { useSession } from '@/sdk/useBuccanet';

import { addContactLink } from '../actions';
import { contactsStrings as s } from '../constants/strings';

const messageOf = (cause: unknown): string => (cause instanceof Error ? cause.message : String(cause));

/** A contact link: the person's card rides in the fragment, which the browser never sends. */
export const ContactPage = () => {
  const session = useSession();
  const navigate = useNavigate();
  const link = `${window.location.origin}/contact${useLocation().hash}`;
  const [error, setError] = useState<string | null>(null);
  const add = async () => {
    setError(null);
    await addContactLink(session, link).then(() => navigate('/'), (cause: unknown) => setError(messageOf(cause)));
  };
  return (
    <main className="grid min-h-full place-items-center p-6">
      <div className="w-full max-w-md space-y-5 rounded-sheet border border-line bg-surface p-6">
        <p className="font-mono text-label text-accent-fg">{s.pageEyebrow}</p>
        <h1 className="text-display font-semibold">{s.pageTitle}</h1>
        <p className="text-muted">{s.pageBody}</p>
        {error ? <p role="alert" className="text-danger">{error}</p> : null}
        <Button className="w-full" onClick={() => void add()}>{s.addContact}</Button>
      </div>
    </main>
  );
};
