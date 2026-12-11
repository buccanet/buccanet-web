import { useMemo, useState } from 'react';
import { X } from 'lucide-react';

import { CheckMark } from '@/components/ui/CheckMark';
import { Icon } from '@/components/ui/Icon';
import { SearchField } from '@/components/ui/SearchField';
import { PhotoAvatar } from '@/features/profile/components/PhotoAvatar';
import { useBuccanet } from '@/sdk/useBuccanet';

import { groupStrings as t } from '../constants/groupStrings';
import { invitablePeople, matchingPeople, type Person } from '../utils/people';

interface PeopleStepProps {
  chosen: string[];
  onChosen: (persons: string[]) => void;
}

const CHIP = 'inline-flex h-8 items-center gap-1 rounded-full bg-accent/15 ps-1 pe-2 text-label text-fg ring-1 '
  + 'ring-accent-fg hover:bg-accent/25';
const ROW = 'flex w-full items-center gap-3 rounded-control px-2 py-2 text-start transition enabled:hover:bg-raised '
  + 'enabled:active:bg-line disabled:opacity-60';

/** The people chosen, each a chip that a tap takes off. */
const Chips = ({ people, onRemove }: { people: Person[]; onRemove: (personId: string) => void }) => (
  <div aria-label={t.chosen(people.length)} className="flex flex-wrap gap-2">
    {people.length === 0 ? <p className="text-label text-muted">{t.nobodyChosen}</p> : null}
    {people.map((person) => (
      <button
        key={person.personId} type="button" className={CHIP} aria-label={t.remove(person.name)}
        onClick={() => onRemove(person.personId)}
      >
        <PhotoAvatar name={person.name} kind={person.kind} photo={person.photo} size={24} />
        {person.name}
        <Icon icon={X} size="0.875rem" className="text-muted" />
      </button>
    ))}
  </div>
);

/** One person to pick; a contact no invitation reaches yet shows why and cannot be picked. */
const PersonRow = ({ person, chosen, onToggle }: { person: Person; chosen: boolean; onToggle: () => void }) => (
  <li>
    <button
      type="button" role="checkbox" aria-checked={chosen} onClick={onToggle} className={ROW}
      disabled={person.invitable === false}
    >
      <PhotoAvatar name={person.name} kind={person.kind} photo={person.photo} size={32} />
      <span className="min-w-0 flex-1">
        <span className={`block truncate text-label ${person.kind === 'agent' ? 'font-mono' : ''}`}>{person.name}</span>
        {person.invitable === false ? <span className="block text-caption text-muted">{t.notReachable}</span> : null}
      </span>
      {person.invitable === false ? null : <CheckMark on={chosen} />}
    </button>
  </li>
);

/**
 * The first step: the people to invite, from the person's contacts and the people it shares a room with. The chosen
 * stay above the search as chips, whatever the search shows, so clearing the search keeps them.
 */
export const PeopleStep = ({ chosen, onChosen }: PeopleStepProps) => {
  const { contacts, blocked, rooms } = useBuccanet();
  const [query, setQuery] = useState('');
  const people = useMemo(() => invitablePeople(contacts, blocked, rooms), [contacts, blocked, rooms]);
  const shown = matchingPeople(people, query);
  const toggle = (personId: string) =>
    onChosen(chosen.includes(personId) ? chosen.filter((id) => id !== personId) : [...chosen, personId]);
  const chosenPeople = chosen.flatMap((id) => people.filter((person) => person.personId === id));
  return (
    <div className="space-y-3">
      <Chips people={chosenPeople} onRemove={toggle} />
      <SearchField label={t.search} value={query} onChange={setQuery} autoFocus />
      {people.length === 0 ? <p className="text-label text-muted">{t.noPeople}</p> : null}
      {people.length > 0 && shown.length === 0 ? <p className="text-label text-muted">{t.noMatch}</p> : null}
      <ul aria-label={t.people} className="scroll-thin max-h-72 space-y-1 overflow-y-auto">
        {shown.map((person) => (
          <PersonRow
            key={person.personId} person={person} chosen={chosen.includes(person.personId)}
            onToggle={() => toggle(person.personId)}
          />
        ))}
      </ul>
    </div>
  );
};
