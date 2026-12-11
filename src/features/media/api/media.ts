/** Attachments through the SDK client of the device the page acts as. */

import type { AttachmentDraft } from '@/sdk/messageTypes';
import type { DeviceSession } from '@/sdk/session';
import type { ChatMessage } from '@/sdk/types';

/** Keeps the attachments and puts the message that carries them in the outbox, pending, with `caption` as its text. */
export const queueMedia = async (
  session: DeviceSession, roomId: string, caption: string, drafts: AttachmentDraft[], replyTo?: string,
): Promise<ChatMessage> => {
  const message = (await session.requireClient().queueMedia(roomId, caption, drafts, replyTo ?? null)) as ChatMessage;
  void session.refreshRooms();
  return message;
};

/** The whole bytes of an attachment, once this device holds them. */
export const mediaBytes = async (session: DeviceSession, attachmentId: string): Promise<Uint8Array | null> =>
  (await session.requireClient().media(attachmentId)) ?? null;

export const mediaThumbnail = async (session: DeviceSession, attachmentId: string): Promise<Uint8Array | null> =>
  (await session.requireClient().mediaThumbnail(attachmentId)) ?? null;
