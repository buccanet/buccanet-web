import { useState } from 'react';

import { useControlState } from '@/components/ui/useControlState';

import type { DeviceSession } from '@/sdk/session';
import type { Contact } from '@/sdk/types';
import { useBuccanet, useSession } from '@/sdk/useBuccanet';

import { addedNote } from '../utils/addedNote';

type AddContact = (session: DeviceSession, value: string) => Promise<Contact[]>;

const messageOf = (cause: unknown): string => (cause instanceof Error ? cause.message : String(cause));

/** Adds a contact from what the person typed or pasted, and says who it added or why it failed. */
export const useAddContact = (add: AddContact, errorText: (cause: unknown) => string = messageOf) => {
  const session = useSession();
  const { contacts } = useBuccanet();
  const { state, busy, run } = useControlState();
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  /** True once the contact is added. */
  const submit = async (value: string): Promise<boolean> => {
    const before = contacts;
    setError(null);
    setNote(null);
    const after = await run(() => add(session, value).catch((cause: unknown) => {
      setError(errorText(cause));
      throw cause;
    }));
    if (after) {
      setNote(addedNote(before, after));
    }
    return Boolean(after);
  };
  return { state, busy, error, note, submit };
};
