import { useState, type FormEvent } from 'react';

import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/TextField';

import { claimFriendName } from '../actions';
import { useAddContact } from '../hooks/useAddContact';
import { claimErrorText } from '../utils/friendNameErrors';
import { AddNotes } from './AddNotes';
import { SectionTitle } from './SectionTitle';

/** The field that adds a friend from the one time name they shared, such as @funnyMonkey. */
export const AddByName = () => {
  const [name, setName] = useState('');
  const { busy, error, note, submit } = useAddContact(claimFriendName, claimErrorText);
  const add = async (event: FormEvent) => {
    event.preventDefault();
    if (await submit(name.trim())) {
      setName('');
    }
  };
  return (
    <form onSubmit={add} className="space-y-3">
      <SectionTitle>Add by name</SectionTitle>
      <TextField
        id="friend-name" label="Your friend's name" value={name} placeholder="@funnyMonkey" autoComplete="off"
        autoCapitalize="off" spellCheck={false} onChange={(event) => setName(event.target.value)}
      />
      <Button type="submit" className="w-full" disabled={busy || !name.trim()}>Add friend</Button>
      <AddNotes note={note} error={error} />
    </form>
  );
};
