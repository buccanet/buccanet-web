import { useEffect, useState } from 'react';

import { Button } from '@/components/ui/Button';
import { QrCode } from '@/components/ui/QrCode';
import { useSession } from '@/sdk/useBuccanet';

import { contactLink } from '../actions';
import { SectionTitle } from './SectionTitle';

const messageOf = (cause: unknown): string => (cause instanceof Error ? cause.message : String(cause));

/** The person's contact link as a QR code drawn in this page, and a button that copies the link. */
export const ContactQr = () => {
  const session = useSession();
  const [link, setLink] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  useEffect(() => {
    contactLink(session).then(setLink, (cause: unknown) => setNote(messageOf(cause)));
  }, [session]);
  const copy = async () => {
    if (link) {
      await navigator.clipboard.writeText(link).then(
        () => setNote('Your contact link is copied. Whoever opens it can add you and message you.'),
        () => setNote(link),
      );
    }
  };
  return (
    <section className="space-y-3">
      <SectionTitle>My QR code</SectionTitle>
      <div className="grid place-items-center">
        {link ? <QrCode value={link} label="QR code of your contact link" /> : (
          <div className="aspect-square w-full max-w-80 animate-pulse rounded-xl bg-ink-3" aria-hidden />
        )}
      </div>
      <p className="text-xs leading-relaxed text-chalk-2">
        A friend scans it with the Buccanet app on a phone to add you. It holds your contact link, which keeps your
        card away from the relay.
      </p>
      <Button variant="outline" className="w-full" disabled={!link} onClick={() => void copy()}>
        Copy my contact link
      </Button>
      {note ? <p className="text-sm text-chalk-2" role="status">{note}</p> : null}
    </section>
  );
};
