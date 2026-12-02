import { useState, type FormEvent } from 'react';

import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { TextField } from '@/components/ui/TextField';
import { useBuccanet, useSession } from '@/sdk/useBuccanet';

import { useNavigate } from 'react-router';

import { addContactLink, contactLink, openDirect, removeContact } from '../actions';

const messageOf = (cause: unknown): string => (cause instanceof Error ? cause.message : String(cause));

/** The contacts, the link that adds the person here, and a field to add someone from a link. */
export const ContactsDialog = ({ onClose }: { onClose: () => void }) => {
  const state = useBuccanet();
  const session = useSession();
  const [link, setLink] = useState('');
  const [note, setNote] = useState<string | null>(null);
  const navigate = useNavigate();

  const message = async (personId: string) => {
    await openDirect(session, personId).then(
      (room) => {
        onClose();
        void navigate(`/chat/${room.roomId}`);
      },
      (cause: unknown) => setNote(messageOf(cause)),
    );
  };

  const copyOwn = async () => {
    const own = await contactLink(session);
    await navigator.clipboard.writeText(own).then(
      () => setNote('Your contact link is copied. Whoever opens it can add you and message you.'),
      () => setNote(own),
    );
  };

  const add = async (event: FormEvent) => {
    event.preventDefault();
    setNote(null);
    await addContactLink(session, link.trim()).then(() => setLink(''), (cause: unknown) => setNote(messageOf(cause)));
  };

  return (
    <Modal title="Contacts" onClose={onClose}>
      {state.contacts.length === 0 ? <p className="text-sm text-chalk-2">No contacts yet. Add someone from a room, or from their contact link.</p> : null}
      <ul className="space-y-1">
        {state.contacts.map((contact) => (
          <li key={contact.personId} className="flex items-center gap-2.5 py-1">
            <Avatar name={contact.name} kind={contact.kind} size={30} />
            <span className="min-w-0 flex-1 truncate text-sm">{contact.name}</span>
            <span className="text-[11px] text-chalk-2">{contact.devices.length === 1 ? '1 device' : `${contact.devices.length} devices`}</span>
            <Button variant="ghost" className="h-7 px-2 text-[11px]" onClick={() => void message(contact.personId)}>Message</Button>
            <Button variant="ghost" className="h-7 px-2 text-[11px]" onClick={() => void removeContact(session, contact.personId)}>Remove</Button>
          </li>
        ))}
      </ul>
      <form onSubmit={add} className="space-y-2">
        <TextField label="Add from a contact link" value={link} onChange={(event) => setLink(event.target.value)} placeholder="https://app.buccanet.com/contact#…" />
        <Button type="submit" variant="outline" className="w-full" disabled={!link.trim()}>Add contact</Button>
      </form>
      <Button className="w-full" onClick={() => void copyOwn()}>Copy my contact link</Button>
      {note ? <p className="text-sm text-chalk-2" role="status">{note}</p> : null}
    </Modal>
  );
};
