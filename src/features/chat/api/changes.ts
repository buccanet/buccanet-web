/** What the person does to a message, through the SDK client of the device the page acts as. */

import type { DeviceSession } from '@/sdk/session';
import type { MessageActions, ReactionDetail, Receipt } from '@/sdk/messageTypes';
import type { ChatMessage, MessagePage, RoomInfo } from '@/sdk/types';

/** Reads the room list again after a change that moves its preview, its order or its pinned messages. */
const andRooms = async <T>(session: DeviceSession, change: Promise<T>): Promise<T> => {
  const result = await change;
  void session.refreshRooms();
  return result;
};

/** Puts a text that answers `replyTo` in the outbox and returns it at once, pending. */
export const queueReply = (session: DeviceSession, roomId: string, text: string, replyTo: string) =>
  andRooms(session, session.requireClient().queueReply(roomId, text, replyTo) as Promise<ChatMessage>);

export const editMessage = (session: DeviceSession, roomId: string, messageId: string, text: string) =>
  andRooms(session, session.requireClient().editMessage(roomId, messageId, text) as Promise<ChatMessage>);

export const deleteForEveryone = (session: DeviceSession, roomId: string, messageId: string) =>
  andRooms(session, session.requireClient().deleteForEveryone(roomId, messageId));

export const deleteForMe = (session: DeviceSession, roomId: string, messageId: string) =>
  andRooms(session, session.requireClient().deleteForMe(roomId, messageId));

export const undoDeleteForMe = (session: DeviceSession, roomId: string, messageId: string) =>
  andRooms(session, session.requireClient().undoDeleteForMe(roomId, messageId));

/** Reacts with an emoji, replacing the person's reaction; an empty emoji takes it back. */
export const react = async (session: DeviceSession, roomId: string, messageId: string, emoji: string) =>
  (await session.requireClient().react(roomId, messageId, emoji)) as ChatMessage;

/** Pins a message for every member for `durationMs`; 0 unpins it. */
export const pinMessage = (session: DeviceSession, roomId: string, messageId: string, durationMs: number) =>
  andRooms(session, session.requireClient().pinMessage(roomId, messageId, durationMs) as Promise<ChatMessage>);

export const setStarred = async (session: DeviceSession, roomId: string, messageId: string, starred: boolean) =>
  (await session.requireClient().setStarred(roomId, messageId, starred)) as ChatMessage;

/** Every starred message this device holds, newest first. */
export const starredMessages = async (session: DeviceSession): Promise<ChatMessage[]> =>
  (await session.requireClient().starredMessages()) as ChatMessage[];

/** Sends a copy of a message to other rooms, marked forwarded. */
export const forwardMessage = (session: DeviceSession, roomId: string, messageId: string, toRooms: string[]) =>
  andRooms(session, session.requireClient().forwardMessage(roomId, messageId, toRooms) as Promise<ChatMessage[]>);

/**
 * Opens, or finds, the direct chat with a message's author, with the message quoted in that chat's draft, for a
 * private reply; the rooms are read again so the chat opens with its reply bar.
 */
export const openPrivateReply = async (session: DeviceSession, roomId: string, messageId: string) => {
  const room = (await session.requireClient().openPrivateReply(roomId, messageId)) as RoomInfo;
  await session.refreshRooms();
  return room;
};

export const messageActions = async (session: DeviceSession, roomId: string, messageId: string) =>
  (await session.requireClient().messageActions(roomId, messageId)) as MessageActions;

export const reactionDetails = async (session: DeviceSession, roomId: string, messageId: string) =>
  (await session.requireClient().reactions(roomId, messageId)) as ReactionDetail[];

export const receipts = async (session: DeviceSession, roomId: string, messageId: string) =>
  (await session.requireClient().receipts(roomId, messageId)) as Receipt[];

/** The page around one message, to jump to it; null when the device no longer holds it. */
export const messageWindow = async (session: DeviceSession, roomId: string, messageId: string, radius: number) =>
  ((await session.requireClient().messageWindow(roomId, messageId, radius)) ?? null) as MessagePage | null;

/** The messages after `afterSeq`, oldest first, to read on from a jump. */
export const messagesAfter = async (session: DeviceSession, roomId: string, afterSeq: number) =>
  (await session.requireClient().messages(roomId, afterSeq)) as ChatMessage[];
