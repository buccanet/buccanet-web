import { useState } from 'react';

import { Button } from '@/components/ui/Button';
import { PhotoAvatar } from '@/features/profile/components/PhotoAvatar';
import { useBuccanet, useSession } from '@/sdk/useBuccanet';

import { unblockPerson } from '../actions';
import { contactsStrings as s } from '../constants/strings';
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
      <SectionTitle>{s.blocked}</SectionTitle>
      <ul aria-label={s.blocked} className="space-y-1">
        {blocked.map((person) => (
          <li key={person.personId} className="flex items-center gap-3 py-1">
            <PhotoAvatar name={person.name} kind={person.kind} photo={person.photo} size={30} />
            <span className="min-w-0 flex-1 truncate text-label text-muted">{person.name}</span>
            <Button variant="outline" size="small" onClick={() => unblock(person.personId)}>
              {s.unblock}
            </Button>
          </li>
        ))}
      </ul>
      {error ? <p role="alert" className="text-label text-danger">{error}</p> : null}
    </section>
  );
};
