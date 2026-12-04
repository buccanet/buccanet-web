import type { Contact } from '@/sdk/types';

/** Names the person an add brought into the contacts, from the lists before and after it. */
export const addedNote = (before: Contact[], after: Contact[]): string => {
  const known = new Set(before.map((contact) => contact.personId));
  const added = after.find((contact) => !known.has(contact.personId));
  return added ? `${added.name} is in your contacts.` : 'This person was in your contacts already.';
};
