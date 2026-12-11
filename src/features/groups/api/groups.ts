/** Creating a group in one call, through the SDK client of the device the page acts as. */

import type { SettingsEdit } from '@/sdk/roomTypes';
import type { DeviceSession } from '@/sdk/session';
import type { RoomInfo, RoomPolicy } from '@/sdk/types';

export interface GroupDraft {
  title: string;
  description?: string;
  /** A JPEG of 64 KB at most. */
  photo?: Uint8Array;
  /** The fields of the policy the person set; the others keep the room defaults. */
  policy: Partial<RoomPolicy>;
  settings: SettingsEdit;
  /** The persons invited, by person id. */
  persons: string[];
}

/** Bytes as unpadded URL safe base64, as the SDK takes a group's photo. */
const base64Url = (bytes: Uint8Array): string =>
  btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

/** Creates the group with everything the person chose, checked before the room exists, and invites its persons. */
export const createGroup = async (session: DeviceSession, draft: GroupDraft): Promise<RoomInfo> => {
  const { photo, description, ...rest } = draft;
  // A field the SDK reads as absent is left out: an undefined property reaches it as a value of no type.
  const room = (await session.requireClient().createGroup({
    ...rest, ...(description ? { description } : {}), ...(photo ? { photo: base64Url(photo) } : {}),
  })) as RoomInfo;
  await session.refreshRooms();
  return room;
};
