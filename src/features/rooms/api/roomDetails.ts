/** A room's description, photo and settings, which its admins change, and a member's safety number. */

import type { SettingsEdit, SharedKind } from '@/sdk/roomTypes';
import type { DeviceSession } from '@/sdk/session';
import type { ChatMessage, RoomInfo } from '@/sdk/types';

const andRooms = async <T>(session: DeviceSession, change: Promise<T>): Promise<T> => {
  const result = await change;
  await session.refreshRooms();
  return result;
};

export const setRoomSettings = (session: DeviceSession, roomId: string, edit: SettingsEdit) =>
  andRooms(session, session.requireClient().setRoomSettings(roomId, edit) as Promise<RoomInfo>);

export const setRoomDescription = (session: DeviceSession, roomId: string, description: string) =>
  andRooms(session, session.requireClient().setRoomDescription(roomId, description) as Promise<RoomInfo>);

export const renameRoom = (session: DeviceSession, roomId: string, title: string) =>
  andRooms(session, session.requireClient().renameRoom(roomId, title) as Promise<RoomInfo>);

/** Sets the room's photo, a JPEG of 64 KB at most; empty bytes remove it. */
export const setRoomPhoto = (session: DeviceSession, roomId: string, bytes: Uint8Array) =>
  andRooms(session, session.requireClient().setRoomPhoto(roomId, bytes) as Promise<RoomInfo>);

export const roomPhoto = async (session: DeviceSession, roomId: string): Promise<Uint8Array | null> =>
  (await session.requireClient().roomPhoto(roomId)) ?? null;

/** Leaves the room: its messages stop and this device deletes its keys. */
export const leaveRoom = (session: DeviceSession, roomId: string) =>
  andRooms(session, session.requireClient().leaveRoom(roomId));

/**
 * Leaves a group this device is the only admin of, handing the role to `successorDeviceId` first with an admin key
 * the relay knows, so the successor acts as admin once this device is gone.
 */
export const leaveRoomHandingOver = (session: DeviceSession, roomId: string, successorDeviceId: string) =>
  andRooms(session, session.requireClient().leaveRoomHandingOver(roomId, successorDeviceId));

/** The 60 digits two members compare to check each other's devices. */
export const safetyNumber = (session: DeviceSession, deviceId: string): Promise<string> =>
  session.requireClient().safetyNumber(deviceId);

export const setVerified = (session: DeviceSession, deviceId: string, verified: boolean) =>
  andRooms(session, session.requireClient().setVerified(deviceId, verified));

/** The messages of a room that hold photos and videos, files, voice messages, links or polls, newest first. */
export const sharedInRoom = async (session: DeviceSession, roomId: string, kind: SharedKind): Promise<ChatMessage[]> =>
  (await session.requireClient().sharedInRoom(roomId, kind)) as ChatMessage[];
