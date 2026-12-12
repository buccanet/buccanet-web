import { useState } from 'react';

import { Modal } from '@/components/ui/Modal';
import { SearchField } from '@/components/ui/SearchField';
import { PhotoAvatar } from '@/features/profile/components/PhotoAvatar';
import type { ChatMessage, Contact } from '@/sdk/types';
import { useBuccanet, useSession } from '@/sdk/useBuccanet';

import { queueContact } from '../actions';
import { contactsStrings as s } from '../constants/strings';
import { searchContacts } from '../utils/contactSearch';

interface ShareContactDialogProps {
  roomId: string;
  onQueued: (message: ChatMessage) => void;
  onClose: () => void;
}

const ROW = 'flex w-full items-center gap-3 rounded-control px-2 py-2 text-start transition hover:bg-raised '
  + 'active:bg-line disabled:opacity-50';

const messageOf = (cause: unknown): string => (cause instanceof Error ? cause.message : String(cause));

/** One of the person's contacts to share; a tap sends its card. */
const ContactRow = ({ contact, busy, onShare }: { contact: Contact; busy: boolean; onShare: () => void }) => (
  <li>
    <button type="button" className={ROW} disabled={busy} onClick={onShare} aria-label={`${s.share} ${contact.name}`}>
      <PhotoAvatar name={contact.name} kind={contact.kind} photo={contact.photo} size={32} />
      <span className={`min-w-0 flex-1 truncate text-label ${contact.kind === 'agent' ? 'font-mono' : ''}`}>
        {contact.name}
      </span>
    </button>
  </li>
);

/** The person's contacts, searchable; picking one shares its contact card in the room. */
export const ShareContactDialog = ({ roomId, onQueued, onClose }: ShareContactDialogProps) => {
  const session = useSession();
  const { contacts } = useBuccanet();
  const [query, setQuery] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const share = (contact: Contact) => {
    setBusy(true);
    void queueContact(session, roomId, contact.personId).then((message) => {
      onQueued(message);
      onClose();
    }, (cause: unknown) => {
      setError(messageOf(cause));
      setBusy(false);
    });
  };
  const shown = searchContacts(contacts.filter((contact) => !contact.blocked), query);
  return (
    <Modal title={s.shareTitle} onClose={onClose}>
      <SearchField label={s.searchLabel} value={query} onChange={setQuery} autoFocus />
      {shown.length === 0 ? <p className="text-label text-muted">{s.noMatch}</p> : null}
      <ul className="scroll-thin max-h-72 space-y-1 overflow-y-auto">
        {shown.map((contact) => (
          <ContactRow key={contact.personId} contact={contact} busy={busy} onShare={() => share(contact)} />
        ))}
      </ul>
      {error ? <p role="alert" className="text-label text-danger">{error}</p> : null}
    </Modal>
  );
};
