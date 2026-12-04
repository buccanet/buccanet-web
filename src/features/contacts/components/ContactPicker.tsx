import { useState } from 'react';

import { TextField } from '@/components/ui/TextField';
import { PhotoAvatar } from '@/features/profile/components/PhotoAvatar';
import type { Contact } from '@/sdk/types';

import { searchContacts } from '../utils/contactSearch';

interface PickRowProps {
  contact: Contact;
  picked: boolean;
  onToggle: () => void;
}

/** A contact the person picks or leaves, drawn as a checkbox of the app. */
const PickRow = ({ contact, picked, onToggle }: PickRowProps) => (
  <li>
    <button
      type="button" role="checkbox" aria-checked={picked} onClick={onToggle}
      className="flex w-full items-center gap-2.5 rounded-xl px-2 py-1.5 text-left transition hover:bg-ink-3"
    >
      <PhotoAvatar name={contact.name} kind={contact.kind} photo={contact.photo} size={30} />
      <span className={`min-w-0 flex-1 truncate text-sm ${contact.kind === 'agent' ? 'font-mono' : ''}`}>
        {contact.name}
      </span>
      <span
        aria-hidden
        className={`grid size-5 place-items-center rounded-md border text-xs font-bold ${
          picked ? 'border-signal bg-signal text-signal-ink' : 'border-line'
        }`}
      >
        {picked ? '✓' : ''}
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
        id="contact-search" label="Search contacts" value={query} placeholder="Name" autoComplete="off"
        onChange={(event) => setQuery(event.target.value)}
      />
      {shown.length === 0 ? <p className="text-sm text-chalk-2">No contact has this name.</p> : null}
      <ul aria-label="Contacts" className="scroll-thin max-h-72 space-y-0.5 overflow-y-auto">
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
