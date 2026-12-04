import type { Contact } from '@/sdk/types';

/** The contacts whose name holds the query, in any case; all of them for an empty query. */
export const searchContacts = (contacts: Contact[], query: string): Contact[] => {
  const needle = query.trim().toLowerCase();
  return needle ? contacts.filter((contact) => contact.name.toLowerCase().includes(needle)) : contacts;
};
