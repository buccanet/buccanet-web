import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import type { Contact, RoomInfo } from '@/sdk/types';
import { useBuccanet } from '@/sdk/useBuccanet';

import { useInviteContacts } from '../hooks/useInviteContacts';
import { ContactPicker } from './ContactPicker';

const names = (contacts: Contact[], ids: string[]): string =>
  contacts.filter((contact) => ids.includes(contact.personId)).map((contact) => contact.name).join(', ');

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
    <Modal title="Add people" onClose={onClose}>
      {candidates.length === 0 ? (
        <p className="text-sm text-chalk-2">
          Every contact is in this room or invited. An invite link reaches anyone else.
        </p>
      ) : (
        <ContactPicker contacts={candidates} picked={picked} onChange={setPicked} />
      )}
      {invited.length > 0 ? (
        <p role="status" className="text-sm text-signal">
          Invited {names(state.contacts, invited)}. Those who have you as a contact join now. The others see your
          invitation in their app.
        </p>
      ) : null}
      {error ? <p role="alert" className="text-sm text-danger">{error}</p> : null}
      <div className="flex justify-end gap-2">
        <Button variant="ghost" onClick={onClose}>Close</Button>
        <Button disabled={busy || picked.length === 0} onClick={() => void invite()}>
          {picked.length > 1 ? `Invite ${picked.length} people` : 'Invite'}
        </Button>
      </div>
    </Modal>
  );
};
