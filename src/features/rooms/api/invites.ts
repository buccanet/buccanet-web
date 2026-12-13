/** A room's invite links, as the device that made them holds them. */

import type { DeviceSession } from '@/sdk/session';
import type { InviteLinkInfo } from '@/sdk/types';

/** The links this device made for the room that still work, newest first. */
export const inviteLinks = async (session: DeviceSession, roomId: string): Promise<InviteLinkInfo[]> =>
  (await session.requireClient().inviteLinks(roomId)) as InviteLinkInfo[];

/** Revokes a link as the room's admin: whoever opens it is told it no longer works. */
export const revokeInvite = (session: DeviceSession, roomId: string, inviteId: string): Promise<void> =>
  session.requireClient().revokeInvite(roomId, inviteId);
