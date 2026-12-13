import { useState, type FormEvent } from 'react';

import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/TextField';

import { claimFriendName } from '../actions';
import { contactsStrings as s } from '../constants/strings';
import { useAddContact } from '../hooks/useAddContact';
import { claimErrorText } from '../utils/friendNameErrors';
import { AddNotes } from './AddNotes';
import { SectionTitle } from './SectionTitle';

/** The field that adds a friend from the one time name they shared, such as @funnyMonkey. */
export const AddByName = () => {
  const [name, setName] = useState('');
  const { state, busy, error, note, submit } = useAddContact(claimFriendName, claimErrorText);
  const add = async (event: FormEvent) => {
    event.preventDefault();
    if (await submit(name.trim())) {
      setName('');
    }
  };
  return (
    <form onSubmit={add} className="space-y-3">
      <SectionTitle>{s.addByName}</SectionTitle>
      <TextField
        id="friend-name" label={s.friendNameField} value={name} placeholder={s.friendNamePlaceholder}
        autoComplete="off" autoCapitalize="off" spellCheck={false} onChange={(event) => setName(event.target.value)}
      />
      <Button type="submit" className="w-full" state={state} disabled={!busy && !name.trim()}>
        {s.addFriendButton}
      </Button>
      <AddNotes note={note} error={error} />
    </form>
  );
};
