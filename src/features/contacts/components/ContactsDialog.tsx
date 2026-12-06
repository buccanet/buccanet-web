import { useState } from 'react';
import { useNavigate } from 'react-router';

import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { PhotoAvatar } from '@/features/profile/components/PhotoAvatar';
import { ReportDialog } from '@/features/report/components/ReportDialog';
import { contactTarget } from '@/features/report/utils/reportTarget';
import type { Contact } from '@/sdk/types';
import { useBuccanet, useSession } from '@/sdk/useBuccanet';

import { openDirect, removeContact } from '../actions';
import { useFriendName } from '../hooks/useFriendName';
import { AddFriendPanel } from './AddFriendPanel';
import { BlockDialog } from './BlockDialog';
import { BlockedList } from './BlockedList';

const messageOf = (cause: unknown): string => (cause instanceof Error ? cause.message : String(cause));

const deviceCount = (count: number): string => (count === 1 ? '1 device' : `${count} devices`);

/** The dialogs a contact's actions open, with the contact they are about. */
type ContactDialog = { kind: 'block' | 'report'; contact: Contact } | null;

interface ContactRowProps {
  contact: Contact;
  onMessage: () => void;
  onRemove: () => void;
  onOpen: (kind: 'block' | 'report') => void;
}

const ContactRow = ({ contact, onMessage, onRemove, onOpen }: ContactRowProps) => (
  <li className="flex gap-2.5 py-1">
    <PhotoAvatar name={contact.name} kind={contact.kind} photo={contact.photo} size={30} />
    <div className="min-w-0 flex-1 space-y-1">
      <div className="flex h-7.5 items-center gap-2.5">
        <span className="min-w-0 flex-1 truncate text-sm">{contact.name}</span>
        <span className="text-[11px] text-chalk-2">{deviceCount(contact.devices.length)}</span>
      </div>
      <div className="-ml-2 flex flex-wrap gap-1">
        <Button variant="ghost" size="tiny" onClick={onMessage}>Message</Button>
        <Button variant="ghost" size="tiny" onClick={onRemove}>Remove</Button>
        <Button variant="ghost" size="tiny" onClick={() => onOpen('report')}>Report…</Button>
        <Button variant="ghost" size="tiny" className="hover:text-danger" onClick={() => onOpen('block')}>Block</Button>
      </div>
    </div>
  </li>
);

/** The block confirmation or the report of a contact. */
const ContactDialogs = ({ dialog, onClose }: { dialog: ContactDialog; onClose: () => void }) => {
  if (dialog?.kind === 'block') {
    return <BlockDialog personId={dialog.contact.personId} name={dialog.contact.name} onClose={onClose} />;
  }
  return dialog?.kind === 'report' ? <ReportDialog target={contactTarget(dialog.contact)} onClose={onClose} /> : null;
};

/** The contacts, each with a direct chat, its removal, its report and its block. */
const ContactList = ({ onOpened }: { onOpened: () => void }) => {
  const state = useBuccanet();
  const session = useSession();
  const navigate = useNavigate();
  const [dialog, setDialog] = useState<ContactDialog>(null);
  const [error, setError] = useState<string | null>(null);
  const message = async (personId: string) => {
    await openDirect(session, personId).then((room) => {
      onOpened();
      void navigate(`/chat/${room.roomId}`);
    }, (cause: unknown) => setError(messageOf(cause)));
  };
  const remove = (personId: string) =>
    void removeContact(session, personId).catch((cause: unknown) => setError(messageOf(cause)));
  if (state.contacts.length === 0) {
    return <p className="text-sm text-chalk-2">No contacts yet. Add a friend, or add someone you met in a room.</p>;
  }
  return (
    <>
      <ul aria-label="Contacts" className="space-y-1">
        {state.contacts.map((contact) => (
          <ContactRow
            key={contact.personId} contact={contact} onMessage={() => void message(contact.personId)}
            onRemove={() => remove(contact.personId)} onOpen={(kind) => setDialog({ kind, contact })}
          />
        ))}
      </ul>
      {error ? <p role="alert" className="text-sm text-danger">{error}</p> : null}
      <ContactDialogs dialog={dialog} onClose={() => setDialog(null)} />
    </>
  );
};

/** The contacts, and the ways to add a friend behind its primary action. */
export const ContactsDialog = ({ onClose }: { onClose: () => void }) => {
  const [adding, setAdding] = useState(false);
  // Held here, so a name shared before going back to the contacts still shows on return.
  const friendName = useFriendName();
  return (
    <Modal title={adding ? 'Add a friend' : 'Contacts'} onClose={onClose}>
      {adding ? (
        <>
          <AddFriendPanel friendName={friendName} />
          <Button variant="ghost" className="w-full" onClick={() => setAdding(false)}>Back to contacts</Button>
        </>
      ) : (
        <>
          <Button className="w-full" onClick={() => setAdding(true)}>Add a friend</Button>
          <ContactList onOpened={onClose} />
          <BlockedList />
        </>
      )}
    </Modal>
  );
};
