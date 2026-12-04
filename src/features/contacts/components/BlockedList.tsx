import { useState } from 'react';

import { Button } from '@/components/ui/Button';
import { PhotoAvatar } from '@/features/profile/components/PhotoAvatar';
import { useBuccanet, useSession } from '@/sdk/useBuccanet';

import { unblockPerson } from '../actions';
import { SectionTitle } from './SectionTitle';

const messageOf = (cause: unknown): string => (cause instanceof Error ? cause.message : String(cause));

/** The persons blocked, each with Unblock: a person that was a contact becomes one again. */
export const BlockedList = () => {
  const { blocked } = useBuccanet();
  const session = useSession();
  const [error, setError] = useState<string | null>(null);
  if (blocked.length === 0) {
    return null;
  }
  const unblock = (personId: string) =>
    void unblockPerson(session, personId).catch((cause: unknown) => setError(messageOf(cause)));
  return (
    <section className="space-y-2">
      <SectionTitle>Blocked</SectionTitle>
      <ul aria-label="Blocked" className="space-y-1">
        {blocked.map((person) => (
          <li key={person.personId} className="flex items-center gap-2.5 py-1">
            <PhotoAvatar name={person.name} kind={person.kind} photo={person.photo} size={30} />
            <span className="min-w-0 flex-1 truncate text-sm text-chalk-2">{person.name}</span>
            <Button variant="outline" className="h-8 px-3 text-xs" onClick={() => unblock(person.personId)}>
              Unblock
            </Button>
          </li>
        ))}
      </ul>
      {error ? <p role="alert" className="text-sm text-danger">{error}</p> : null}
    </section>
  );
};
