import { useState, type FormEvent } from 'react';

import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/TextField';

import { addContactLink } from '../actions';
import { useAddContact } from '../hooks/useAddContact';
import { AddNotes } from './AddNotes';
import { SectionTitle } from './SectionTitle';

/** The field that adds a friend from a contact link they copied. Their QR code holds the same link. */
export const AddByLink = () => {
  const [link, setLink] = useState('');
  const { busy, error, note, submit } = useAddContact(addContactLink);
  const add = async (event: FormEvent) => {
    event.preventDefault();
    if (await submit(link.trim())) {
      setLink('');
    }
  };
  return (
    <form onSubmit={add} className="space-y-3">
      <SectionTitle>Paste a link</SectionTitle>
      <TextField
        id="contact-link" label="Contact link" value={link} placeholder="https://app.buccanet.com/contact#…"
        hint="The phone apps scan QR codes. Here, paste the link your friend copied." autoComplete="off"
        spellCheck={false} onChange={(event) => setLink(event.target.value)}
      />
      <Button type="submit" variant="outline" className="w-full" disabled={busy || !link.trim()}>Add contact</Button>
      <AddNotes note={note} error={error} />
    </form>
  );
};
