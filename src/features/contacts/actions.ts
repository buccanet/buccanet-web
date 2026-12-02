/** Contact changes, through the SDK client of the person's device. Each comes back as the new list. */

import type { DeviceSession } from '@/sdk/session';
import type { Contact, RoomInfo } from '@/sdk/types';

export const addContact = async (session: DeviceSession, personId: string): Promise<Contact[]> =>
  (await session.requireClient().addContact(personId)) as Contact[];

/** Adds the person of a contact link once its card checks out. */
export const addContactLink = async (session: DeviceSession, link: string): Promise<Contact[]> =>
  (await session.requireClient().addContactLink(link)) as Contact[];

export const removeContact = async (session: DeviceSession, personId: string): Promise<Contact[]> =>
  (await session.requireClient().removeContact(personId)) as Contact[];

export const contactLink = async (session: DeviceSession): Promise<string> => session.requireClient().contactLink();

/** The direct chat with a person: the one held, or a new one whose invitation waits in its mailbox. */
export const openDirect = async (session: DeviceSession, personId: string): Promise<RoomInfo> => {
  const room = (await session.requireClient().openDirect(personId)) as RoomInfo;
  await session.refreshRooms();
  return room;
};

export const inviteContacts = async (session: DeviceSession, roomId: string, persons: string[]): Promise<void> => {
  await session.requireClient().inviteContacts(roomId, persons);
};

export const answerInvitation = async (session: DeviceSession, letterId: string, accept: boolean): Promise<void> => {
  const client = session.requireClient();
  await (accept ? client.acceptInvitation(letterId) : client.declineInvitation(letterId));
  await session.refreshInvitations();
};
