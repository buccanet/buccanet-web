/** The devices of the person: linking one, letting it in by its code, unlinking one, and deleting this one. */

import type { DeviceSession } from '@/sdk/session';
import type { PendingJoin } from '@/sdk/types';

export const linkDevice = async (session: DeviceSession): Promise<string> => session.requireClient().linkDevice();

/** Asks to join a person's devices; returns the code this screen shows. */
export const joinAsDevice = async (session: DeviceSession, link: string): Promise<string> =>
  session.requireClient().joinAsDevice(link);

/** The devices waiting in the person's devices room, each with its code. */
export const waitingDevices = (pending: PendingJoin[]): PendingJoin[] =>
  pending.filter((request) => Boolean(request.code));

export const unlinkDevice = async (session: DeviceSession, deviceId: string): Promise<void> => {
  await session.requireClient().unlinkDevice(deviceId);
  await session.refreshRooms();
};

/** Deletes this device on the relay and in this browser; the page then offers a new device. */
export const deleteThisDevice = async (session: DeviceSession): Promise<void> => session.deleteDevice();
