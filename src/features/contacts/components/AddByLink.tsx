import { useState, type FormEvent } from 'react';

import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/TextField';

import { addContactLink } from '../actions';
import { contactsStrings as s } from '../constants/strings';
import { useAddContact } from '../hooks/useAddContact';
import { AddNotes } from './AddNotes';
import { SectionTitle } from './SectionTitle';

/** The field that adds a friend from a contact link they copied. Their QR code holds the same link. */
export const AddByLink = () => {
  const [link, setLink] = useState('');
  const { state, busy, error, note, submit } = useAddContact(addContactLink);
  const add = async (event: FormEvent) => {
    event.preventDefault();
    if (await submit(link.trim())) {
      setLink('');
    }
  };
  return (
    <form onSubmit={add} className="space-y-3">
      <SectionTitle>{s.pasteLink}</SectionTitle>
      <TextField
        id="contact-link" label={s.linkLabel} value={link} placeholder={s.linkPlaceholder} hint={s.linkHint}
        autoComplete="off" spellCheck={false} onChange={(event) => setLink(event.target.value)}
      />
      <Button type="submit" variant="outline" className="w-full" state={state} disabled={!busy && !link.trim()}>
        {s.addContact}
      </Button>
      <AddNotes note={note} error={error} />
    </form>
  );
};
