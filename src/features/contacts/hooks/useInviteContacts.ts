import { useState } from 'react';

import { useSession } from '@/sdk/useBuccanet';

import { inviteContacts } from '../actions';

const messageOf = (cause: unknown): string => (cause instanceof Error ? cause.message : String(cause));

/** The contacts picked for a room, invited all at once, and those invited so far. */
export const useInviteContacts = (roomId: string) => {
  const session = useSession();
  const [picked, setPicked] = useState<string[]>([]);
  const [invited, setInvited] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const invite = async () => {
    setBusy(true);
    setError(null);
    await inviteContacts(session, roomId, picked).then(() => {
      setInvited((done) => [...done, ...picked]);
      setPicked([]);
    }, (cause: unknown) => setError(messageOf(cause)));
    setBusy(false);
  };
  return { picked, setPicked, invited, busy, error, invite };
};
