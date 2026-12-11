import { useEffect, useState } from 'react';

import { Button } from '@/components/ui/Button';
import { QrCode } from '@/components/ui/QrCode';
import { useSession } from '@/sdk/useBuccanet';

import { contactLink } from '../actions';
import { contactsStrings as s } from '../constants/strings';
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
      await navigator.clipboard.writeText(link).then(() => setNote(s.linkCopied), () => setNote(link));
    }
  };
  return (
    <section className="space-y-3">
      <SectionTitle>{s.myQr}</SectionTitle>
      <div className="grid place-items-center">
        {link ? <QrCode value={link} label={s.qrLabel} /> : (
          <div className="aspect-square w-full max-w-80 animate-pulse rounded-control bg-raised" aria-hidden />
        )}
      </div>
      <p className="text-caption leading-relaxed text-muted">{s.qrHint}</p>
      <Button variant="outline" className="w-full" disabled={!link} onClick={() => void copy()}>
        {s.copyLink}
      </Button>
      {note ? <p className="text-label text-muted" role="status">{note}</p> : null}
    </section>
  );
};
