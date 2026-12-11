import { useState } from 'react';
import { Check } from 'lucide-react';

import { Icon } from '@/components/ui/Icon';
import { TextField } from '@/components/ui/TextField';
import { PhotoAvatar } from '@/features/profile/components/PhotoAvatar';
import type { Contact } from '@/sdk/types';

import { contactsStrings as s } from '../constants/strings';
import { searchContacts } from '../utils/contactSearch';

interface PickRowProps {
  contact: Contact;
  picked: boolean;
  onToggle: () => void;
}

const ROW = 'flex w-full items-center gap-3 rounded-control px-2 py-2 text-start transition hover:bg-raised '
  + 'active:bg-line';

const markClass = (picked: boolean): string => [
  'grid size-5 place-items-center rounded-small border',
  picked ? 'border-accent-fg bg-accent text-on-accent' : 'border-line',
].join(' ');

/** A contact the person picks or leaves, drawn as a checkbox of the app. */
const PickRow = ({ contact, picked, onToggle }: PickRowProps) => (
  <li>
    <button type="button" role="checkbox" aria-checked={picked} onClick={onToggle} className={ROW}>
      <PhotoAvatar name={contact.name} kind={contact.kind} photo={contact.photo} size={30} />
      <span className={`min-w-0 flex-1 truncate text-label ${contact.kind === 'agent' ? 'font-mono' : ''}`}>
        {contact.name}
      </span>
      <span aria-hidden className={markClass(picked)}>
        {picked ? <Icon icon={Check} size={14} /> : null}
      </span>
    </button>
  </li>
);

interface ContactPickerProps {
  contacts: Contact[];
  picked: string[];
  onChange: (picked: string[]) => void;
}

/** A searchable list of contacts where the person picks several, by person id. */
export const ContactPicker = ({ contacts, picked, onChange }: ContactPickerProps) => {
  const [query, setQuery] = useState('');
  const shown = searchContacts(contacts, query);
  const toggle = (personId: string) =>
    onChange(picked.includes(personId) ? picked.filter((id) => id !== personId) : [...picked, personId]);
  return (
    <div className="space-y-3">
      <TextField
        id="contact-search" label={s.searchLabel} value={query} placeholder={s.searchPlaceholder} autoComplete="off"
        onChange={(event) => setQuery(event.target.value)}
      />
      {shown.length === 0 ? <p className="text-label text-muted">{s.noMatch}</p> : null}
      <ul aria-label={s.listLabel} className="scroll-thin max-h-72 space-y-1 overflow-y-auto">
        {shown.map((contact) => (
          <PickRow
            key={contact.personId} contact={contact} picked={picked.includes(contact.personId)}
            onToggle={() => toggle(contact.personId)}
          />
        ))}
      </ul>
    </div>
  );
};
