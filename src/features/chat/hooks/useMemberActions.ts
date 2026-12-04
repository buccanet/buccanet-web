import { useState } from 'react';
import { useNavigate } from 'react-router';

import { addContact, openDirect } from '@/features/contacts/actions';
import type { MemberInfo, RoomInfo } from '@/sdk/types';
import { useBuccanet, useSession } from '@/sdk/useBuccanet';

import { setAdmin } from '../actions';

const messageOf = (cause: unknown): string => (cause instanceof Error ? cause.message : String(cause));

/**
 * What the person can do with another member: message it, add it as a contact, block its person, and, as an admin,
 * change its role.
 */
export const useMemberActions = (room: RoomInfo, member: MemberInfo, me: string) => {
  const session = useSession();
  const state = useBuccanet();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const personId = member.personId ?? null;
  const ownPerson = room.members.find((candidate) => candidate.deviceId === me)?.personId;
  // A member of another person: the person's own devices are no one to message, add or block.
  const someoneElse = Boolean(personId) && personId !== ownPerson;
  const run = async (action: () => Promise<unknown>) => {
    setBusy(true);
    setError(null);
    await action().catch((cause: unknown) => setError(messageOf(cause))).finally(() => setBusy(false));
  };
  return {
    busy,
    error,
    canMessage: someoneElse && room.peer !== personId,
    canAdd: someoneElse && !state.contacts.some((contact) => contact.personId === personId),
    canBlock: someoneElse,
    canManage: room.admin && member.deviceId !== me,
    message: () => run(async () => {
      const direct = await openDirect(session, personId ?? '');
      await navigate(`/chat/${direct.roomId}`);
    }),
    add: () => run(() => addContact(session, personId ?? '')),
    toggleAdmin: () => run(() => setAdmin(session, room.roomId, member.deviceId, !member.admin)),
  };
};
