/** Contact changes, through the SDK client of the person's device. Each comes back as the new list. */

import type { DeviceSession } from '@/sdk/session';
import type { Contact } from '@/sdk/types';

export const addContact = async (session: DeviceSession, personId: string): Promise<Contact[]> =>
  (await session.requireClient().addContact(personId)) as Contact[];

/** Adds the person of a contact link once its card checks out. */
export const addContactLink = async (session: DeviceSession, link: string): Promise<Contact[]> =>
  (await session.requireClient().addContactLink(link)) as Contact[];

export const removeContact = async (session: DeviceSession, personId: string): Promise<Contact[]> =>
  (await session.requireClient().removeContact(personId)) as Contact[];

export const contactLink = async (session: DeviceSession): Promise<string> => session.requireClient().contactLink();
