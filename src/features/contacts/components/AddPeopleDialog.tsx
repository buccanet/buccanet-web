import { useState } from 'react';

import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { PhotoAvatar } from '@/features/profile/components/PhotoAvatar';
import type { RoomInfo } from '@/sdk/types';
import { useBuccanet, useSession } from '@/sdk/useBuccanet';

import { inviteContacts } from '../actions';

/** Contacts who are not in the room yet, each invited through its sealed mailbox. */
export const AddPeopleDialog = ({ room, onClose }: { room: RoomInfo; onClose: () => void }) => {
  const state = useBuccanet();
  const session = useSession();
  const [invited, setInvited] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const inRoom = new Set(room.members.map((member) => member.personId).filter(Boolean));
  const candidates = state.contacts.filter((contact) => !inRoom.has(contact.personId));
  const invite = async (personId: string) => {
    setError(null);
    await inviteContacts(session, room.roomId, [personId]).then(
      () => setInvited((done) => [...done, personId]),
      (cause: unknown) => setError(cause instanceof Error ? cause.message : String(cause)),
    );
  };
  return (
    <Modal title="Add people" onClose={onClose}>
      {candidates.length === 0 ? (
        <p className="text-sm text-chalk-2">Every contact is in this room already. Invite links reach anyone else.</p>
      ) : null}
      <ul className="space-y-1">
        {candidates.map((contact) => (
          <li key={contact.personId} className="flex items-center gap-2.5 py-1">
            <PhotoAvatar name={contact.name} kind={contact.kind} photo={contact.photo} size={30} />
            <span className="min-w-0 flex-1 truncate text-sm">{contact.name}</span>
            {invited.includes(contact.personId) ? (
              <span className="text-[11px] text-chalk-2">invited</span>
            ) : (
              <Button variant="outline" className="h-8 px-3" onClick={() => void invite(contact.personId)}>
                Invite
              </Button>
            )}
          </li>
        ))}
      </ul>
      {error ? <p role="alert" className="text-sm text-danger">{error}</p> : null}
    </Modal>
  );
};
