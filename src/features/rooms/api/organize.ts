/** How the person organises rooms, through the SDK of the device the page acts as; the other devices follow. */

import type { DeviceSession } from '@/sdk/session';
import type { ChatList, NotificationLevel } from '@/sdk/types';

/** Runs a change, then reads the rooms again for their order, marks and lists. */
const andRooms = async (session: DeviceSession, change: Promise<unknown>): Promise<void> => {
  await change;
  await session.refreshRooms();
};

export const setRoomPinned = (session: DeviceSession, roomId: string, pinned: boolean) =>
  andRooms(session, session.requireClient().setRoomPinned(roomId, pinned));

export const setArchived = (session: DeviceSession, roomId: string, archived: boolean) =>
  andRooms(session, session.requireClient().setArchived(roomId, archived));

/** Archived rooms stay archived when a message arrives, or come back to the list. */
export const setKeepArchived = (session: DeviceSession, keep: boolean) =>
  andRooms(session, session.requireClient().setKeepArchived(keep));

export const keepArchived = (session: DeviceSession): Promise<boolean> => session.requireClient().keepArchived();

export const setMarkedUnread = (session: DeviceSession, roomId: string, unread: boolean) =>
  andRooms(session, session.requireClient().setMarkedUnread(roomId, unread));

export const setRoomLocked = (session: DeviceSession, roomId: string, locked: boolean) =>
  andRooms(session, session.requireClient().setRoomLocked(roomId, locked));

export const setRoomNotifications = (session: DeviceSession, roomId: string, level: NotificationLevel) =>
  andRooms(session, session.requireClient().setRoomNotifications(roomId, level));

/** Puts the room in exactly these lists of the person. */
export const setRoomLists = (session: DeviceSession, roomId: string, lists: string[]) =>
  andRooms(session, session.requireClient().setRoomLists(roomId, lists));

export const createList = async (session: DeviceSession, name: string): Promise<ChatList> =>
  (await session.requireClient().createList(name)) as ChatList;

export const renameList = (session: DeviceSession, id: string, name: string): Promise<void> =>
  session.requireClient().renameList(id, name);

export const deleteList = (session: DeviceSession, id: string) =>
  andRooms(session, session.requireClient().deleteList(id));
