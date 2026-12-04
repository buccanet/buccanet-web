import { useEffect, useState } from 'react';

import type { FriendName } from '@/sdk/types';
import { useSession } from '@/sdk/useBuccanet';

import { createFriendName } from '../actions';
import { secondsUntil } from '../utils/countdown';

const messageOf = (cause: unknown): string => (cause instanceof Error ? cause.message : String(cause));

/** The current time, read again every second until `until`, in milliseconds. */
const useNowUntil = (until: number | null): number => {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (until === null) {
      return undefined;
    }
    setNow(Date.now());
    const timer = window.setInterval(() => {
      const tick = Date.now();
      setNow(tick);
      if (tick >= until) {
        window.clearInterval(timer);
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [until]);
  return now;
};

export interface FriendNameState {
  name: FriendName | null;
  /** The seconds the name has left, 0 once it expired. */
  left: number;
  busy: boolean;
  error: string | null;
  create: () => Promise<void>;
}

/** The one time friend name this person shares, with the seconds it has left. */
export const useFriendName = (): FriendNameState => {
  const session = useSession();
  const [name, setName] = useState<FriendName | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const now = useNowUntil(name ? Date.parse(name.expiresAt) : null);
  const create = async () => {
    setBusy(true);
    setError(null);
    await createFriendName(session).then(setName, (cause: unknown) => setError(messageOf(cause)));
    setBusy(false);
  };
  return { name, left: name ? secondsUntil(name.expiresAt, now) : 0, busy, error, create };
};
