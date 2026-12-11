import type { Contact } from '@/sdk/types';

import { contactsStrings as s } from '../constants/strings';

/** Names the person an add brought into the contacts, from the lists before and after it. */
export const addedNote = (before: Contact[], after: Contact[]): string => {
  const known = new Set(before.map((contact) => contact.personId));
  const added = after.find((contact) => !known.has(contact.personId));
  return added ? s.added(added.name) : s.alreadyContact;
};
