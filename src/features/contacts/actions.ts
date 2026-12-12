/** Contact changes, through the SDK client of the person's device. Each comes back as the new list. */

import type { DeviceSession } from '@/sdk/session';
import type { ChatMessage, Contact, FriendName, RoomInfo } from '@/sdk/types';

export const addContact = async (session: DeviceSession, personId: string): Promise<Contact[]> =>
  (await session.requireClient().addContact(personId)) as Contact[];

/** Adds the person of a contact link once its card checks out. */
export const addContactLink = async (session: DeviceSession, link: string): Promise<Contact[]> =>
  (await session.requireClient().addContactLink(link)) as Contact[];

export const removeContact = async (session: DeviceSession, personId: string): Promise<Contact[]> =>
  (await session.requireClient().removeContact(personId)) as Contact[];

/** Blocks a person on every device of this person: its invitations are deleted unread, and it leaves the contacts. */
export const blockPerson = async (session: DeviceSession, personId: string): Promise<Contact[]> =>
  (await session.requireClient().block(personId)) as Contact[];

/** Lifts a block on every device of this person; a person that was a contact is one again. */
export const unblockPerson = async (session: DeviceSession, personId: string): Promise<Contact[]> =>
  (await session.requireClient().unblock(personId)) as Contact[];

/** Leaves this person's card on the relay under a fresh one time friend name, for 10 minutes. */
export const createFriendName = async (session: DeviceSession): Promise<FriendName> =>
  (await session.requireClient().createHandle()) as FriendName;

/** Adds the person behind a friend name such as `@funnyMonkey`; the core reads it with or without `@`, in any case. */
export const claimFriendName = async (session: DeviceSession, name: string): Promise<Contact[]> =>
  (await session.requireClient().claimHandle(name)) as Contact[];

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

/** Shares a person in a room as a contact card, which members may add. */
export const queueContact = async (
  session: DeviceSession, roomId: string, personId: string,
): Promise<ChatMessage> => {
  const message = (await session.requireClient().queueContact(roomId, personId)) as ChatMessage;
  void session.refreshRooms();
  return message;
};

/** Adds the person a message shared as a contact card, once its card checks out. */
export const addSharedContact = async (
  session: DeviceSession, roomId: string, messageId: string,
): Promise<Contact[]> => (await session.requireClient().addSharedContact(roomId, messageId)) as Contact[];
