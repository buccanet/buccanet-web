/** This device's photo: setting it and removing it. Both go to every room and to the person's other devices. */

import type { DeviceSession } from '@/sdk/session';

export const setPhoto = async (session: DeviceSession, image: Uint8Array): Promise<void> => {
  await session.requireClient().setPhoto(image);
  await session.refreshOwnPhoto();
  await session.refreshRooms();
};

export const removePhoto = async (session: DeviceSession): Promise<void> => {
  await session.requireClient().removePhoto();
  await session.refreshOwnPhoto();
  await session.refreshRooms();
};
