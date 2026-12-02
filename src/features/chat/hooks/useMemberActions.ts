import { useState } from 'react';
import { useNavigate } from 'react-router';

import { addContact, openDirect } from '@/features/contacts/actions';
import type { MemberInfo, RoomInfo } from '@/sdk/types';
import { useBuccanet, useSession } from '@/sdk/useBuccanet';

import { setAdmin } from '../actions';

const messageOf = (cause: unknown): string => (cause instanceof Error ? cause.message : String(cause));

/** What the person can do with another member: message it, add it as a contact, and, as an admin, change its role. */
export const useMemberActions = (room: RoomInfo, member: MemberInfo, me: string) => {
  const session = useSession();
  const state = useBuccanet();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const personId = member.personId ?? null;
  const other = member.deviceId !== me;
  const run = async (action: () => Promise<unknown>) => {
    setBusy(true);
    setError(null);
    await action().catch((cause: unknown) => setError(messageOf(cause))).finally(() => setBusy(false));
  };
  return {
    busy,
    error,
    canMessage: Boolean(personId) && other && room.peer !== personId,
    canAdd: Boolean(personId) && other && !state.contacts.some((contact) => contact.personId === personId),
    canManage: room.admin && other,
    message: () => run(async () => {
      const direct = await openDirect(session, personId ?? '');
      await navigate(`/chat/${direct.roomId}`);
    }),
    add: () => run(() => addContact(session, personId ?? '')),
    toggleAdmin: () => run(() => setAdmin(session, room.roomId, member.deviceId, !member.admin)),
  };
};
