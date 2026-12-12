/** How rooms without a level of their own notify, shared by every device of the person. */

import type { NotificationDefaults } from '@/sdk/roomTypes';
import type { DeviceSession } from '@/sdk/session';
import type { RoomInfo } from '@/sdk/types';

export const notificationDefaults = async (session: DeviceSession): Promise<NotificationDefaults> =>
  (await session.requireClient().notificationDefaults()) as NotificationDefaults;

/** Sets the levels of direct chats and groups and whether reactions notify, then reads the rooms again. */
export const setNotificationDefaults = async (session: DeviceSession, defaults: NotificationDefaults) => {
  await session.requireClient().setNotificationDefaults(defaults);
  await session.refreshRooms();
};

/** Gives a room back to the level of its category. */
export const resetRoomNotifications = async (session: DeviceSession, roomId: string) => {
  await session.requireClient().resetRoomNotifications(roomId);
  await session.refreshRooms();
};

/** The default that applies to a room: the direct chats' for a direct chat, the groups' for any other. */
export const defaultFor = (defaults: NotificationDefaults, room: RoomInfo) =>
  (room.peer ? defaults.direct : defaults.groups);
