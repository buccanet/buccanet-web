/** The photos and videos this device holds, across the person's rooms, for the in-app gallery. */

import { sharedInRoom } from '@/features/rooms/api/roomDetails';
import type { DeviceSession } from '@/sdk/session';
import type { AttachmentView, ChatMessage } from '@/sdk/types';

/** A photo or video this device holds whole, with the time of the message that brought it. */
export interface HeldMedia {
  attachment: AttachmentView;
  at: string;
}

const visual = (attachment: AttachmentView): boolean =>
  (attachment.kind === 'image' || attachment.kind === 'video') && attachment.state === 'ready';

const heldIn = (messages: ChatMessage[]): HeldMedia[] =>
  messages.flatMap((message) => (message.attachments ?? []).filter(visual).map((attachment) => ({
    attachment, at: message.at,
  })));

/**
 * Every photo and video this device holds whole, newest first, once each. Locked rooms stay out, since their
 * content shows only after the passcode.
 */
export const heldMedia = async (session: DeviceSession): Promise<HeldMedia[]> => {
  const rooms = session.getSnapshot().rooms.filter((room) => !room.locked);
  const pages = await Promise.all(rooms.map((room) => sharedInRoom(session, room.roomId, 'media')));
  const seen = new Set<string>();
  return pages.flatMap(heldIn)
    .sort((a, b) => b.at.localeCompare(a.at))
    .filter(({ attachment }) => !seen.has(attachment.id) && Boolean(seen.add(attachment.id)));
};
