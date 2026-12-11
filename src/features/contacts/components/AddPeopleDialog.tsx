import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { common } from '@/i18n/common';
import type { Contact, RoomInfo } from '@/sdk/types';
import { useBuccanet } from '@/sdk/useBuccanet';

import { contactsStrings as s } from '../constants/strings';
import { useInviteContacts } from '../hooks/useInviteContacts';
import { ContactPicker } from './ContactPicker';

const names = (contacts: Contact[], ids: string[]): string[] =>
  contacts.filter((contact) => ids.includes(contact.personId)).map((contact) => contact.name);

/** The contacts who are not in the room and were not invited from this dialog yet. */
const candidatesOf = (contacts: Contact[], room: RoomInfo, invited: string[]): Contact[] => {
  const inRoom = new Set(room.members.map((member) => member.personId).filter(Boolean));
  return contacts.filter((contact) => !inRoom.has(contact.personId) && !invited.includes(contact.personId));
};

/** Contacts the person picks, all invited at once through their sealed mailboxes. */
export const AddPeopleDialog = ({ room, onClose }: { room: RoomInfo; onClose: () => void }) => {
  const state = useBuccanet();
  const { picked, setPicked, invited, busy, error, invite } = useInviteContacts(room.roomId);
  const candidates = candidatesOf(state.contacts, room, invited);
  return (
    <Modal title={s.addPeople} onClose={onClose}>
      {candidates.length === 0 ? (
        <p className="text-label text-muted">{s.allInvited}</p>
      ) : (
        <ContactPicker contacts={candidates} picked={picked} onChange={setPicked} />
      )}
      {invited.length > 0 ? (
        <p role="status" className="text-label text-accent-fg">{s.invitedNote(names(state.contacts, invited))}</p>
      ) : null}
      {error ? <p role="alert" className="text-label text-danger">{error}</p> : null}
      <div className="flex justify-end gap-2">
        <Button variant="ghost" onClick={onClose}>{common.close}</Button>
        <Button disabled={busy || picked.length === 0} onClick={() => void invite()}>
          {picked.length > 1 ? s.inviteCount(picked.length) : s.invite}
        </Button>
      </div>
    </Modal>
  );
};
