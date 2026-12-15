import { useState } from 'react';
import { useNavigate } from 'react-router';

import { addContact, openDirect, removeContact, unblockPerson } from '@/features/contacts/actions';
import { memberTarget } from '@/features/report/utils/reportTarget';
import type { MemberInfo, RoomInfo } from '@/sdk/types';
import type { Snapshot } from '@/sdk/session';
import { useBuccanet, useSession } from '@/sdk/useBuccanet';

import { removeMember, setAdmin } from '../actions';
import { hasRoles } from '../utils/roomRoles';

const messageOf = (cause: unknown): string => (cause instanceof Error ? cause.message : String(cause));

/** What the person may do with a member, from who it is and what the device holds. */
const abilitiesOf = (room: RoomInfo, member: MemberInfo, me: string, state: Snapshot) => {
  const personId = member.personId ?? null;
  const ownPerson = room.members.find((candidate) => candidate.deviceId === me)?.personId ?? null;
  // A member of another person: the person's own devices are no one to message, add or block.
  const someoneElse = Boolean(personId) && personId !== ownPerson;
  const blocked = state.blocked.some((person) => person.personId === personId);
  const isContact = state.contacts.some((contact) => contact.personId === personId);
  return {
    blocked,
    canMessage: someoneElse && !blocked && room.peer !== personId,
    canAdd: someoneElse && !blocked && !isContact,
    canRemoveContact: someoneElse && isContact,
    canBlock: someoneElse && !blocked,
    canUnblock: someoneElse && blocked,
    // A direct chat has no roles to change and no one to take out: both persons hold it.
    canManage: room.admin && hasRoles(room) && member.deviceId !== me,
    /** Who a report names: any member of another person, its card received or not. */
    reportTarget: member.deviceId === me ? null : memberTarget(room.roomId, member, ownPerson),
  };
};

/**
 * What the person can do with another member: message it, add it as a contact, report it, block or unblock its person,
 * and, as an admin, change its role or take it out of the room.
 */
export const useMemberActions = (room: RoomInfo, member: MemberInfo, me: string) => {
  const session = useSession();
  const state = useBuccanet();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const personId = member.personId ?? '';
  const run = async (action: () => Promise<unknown>) => {
    setBusy(true);
    setError(null);
    await action().catch((cause: unknown) => setError(messageOf(cause))).finally(() => setBusy(false));
  };
  return {
    busy,
    error,
    ...abilitiesOf(room, member, me, state),
    message: () => run(async () => {
      const direct = await openDirect(session, personId);
      await navigate(`/chat/${direct.roomId}`);
    }),
    add: () => run(() => addContact(session, personId)),
    removeFromContacts: () => run(() => removeContact(session, personId)),
    unblock: () => run(() => unblockPerson(session, personId)),
    toggleAdmin: () => run(() => setAdmin(session, room.roomId, member.deviceId, !member.admin)),
    /** Its own errors show in the confirmation that asks for it. */
    remove: () => removeMember(session, room.roomId, member.deviceId),
  };
};
