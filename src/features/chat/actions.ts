/** Every write a member makes, through the SDK client of the device the page acts as. */

import { agentJoinCommand, inviteMessage, type DeviceSession } from '@/sdk/session';
import type {
  ChatMessage, InviteLinkInfo, InvitePreview, JoinPending, MessagePage, Privacy, RoomInfo,
} from '@/sdk/types';

/** Sends a text and resolves once the relay took it; for the page's agent, which needs the relay's answer. */
export const sendText = async (session: DeviceSession, roomId: string, text: string): Promise<ChatMessage> =>
  (await session.requireClient().sendText(roomId, text)) as ChatMessage;

/** Puts a text in the room's outbox and returns it at once, pending; `outgoing` events follow it. */
export const queueText = async (session: DeviceSession, roomId: string, text: string): Promise<ChatMessage> => {
  const message = (await session.requireClient().queueText(roomId, text)) as ChatMessage;
  void session.refreshRooms();
  return message;
};

/** Sends a failed message again under its own id, and returns it pending. */
export const retryMessage = async (session: DeviceSession, roomId: string, messageId: string): Promise<ChatMessage> =>
  (await session.requireClient().retryMessage(roomId, messageId)) as ChatMessage;

/** Takes a failed message out of the outbox without sending it. */
export const discardMessage = async (session: DeviceSession, roomId: string, messageId: string): Promise<void> => {
  await session.requireClient().discardMessage(roomId, messageId);
  await session.refreshRooms();
};

/** The messages that still wait in the room's outbox, pending or failed, in the order they were written. */
export const readOutbox = async (session: DeviceSession, roomId: string): Promise<ChatMessage[]> =>
  (await session.requireClient().outbox(roomId)) as ChatMessage[];

/** Up to `limit` messages before `beforeSeq`, or the newest without it, oldest first. */
export const readPage = async (
  session: DeviceSession, roomId: string, beforeSeq: number | undefined, limit: number,
): Promise<MessagePage> => (await session.requireClient().messagesPage(roomId, beforeSeq, limit)) as MessagePage;

/** Keeps what the person wrote and has not sent, and the message it answers; a blank text and no reply clear it. */
export const saveDraft = async (
  session: DeviceSession, roomId: string, text: string, replyTo: string | undefined,
): Promise<void> => {
  await session.requireClient().setDraft(roomId, text, replyTo ?? null);
  await session.refreshRooms();
};

export const setRoomRules = async (session: DeviceSession, roomId: string, text: string): Promise<RoomInfo> => {
  const room = (await session.requireClient().setRoomRules(roomId, text)) as RoomInfo;
  await session.refreshRooms();
  return room;
};

/** The invite links being made, by room, so two asks at once share one link. */
const making = new Map<string, Promise<string>>();

/** The newest link of this device for the room that still works, else a new one. */
const workingLink = async (session: DeviceSession, roomId: string): Promise<string> => {
  const links = (await session.requireClient().inviteLinks(roomId)) as InviteLinkInfo[];
  return links[0]?.link ?? ((await session.requireClient().createInvite(roomId)) as string);
};

/**
 * An invite link and the message to share it with: the link, and the command agents run. The room's newest working
 * link of this device is shared again, so opening Invite twice makes no second link; revoked or expired ones are
 * never shared.
 */
export const shareableInvite = async (
  session: DeviceSession, roomId: string,
): Promise<{ link: string; message: string }> => {
  const held = making.get(roomId) ?? workingLink(session, roomId).finally(() => making.delete(roomId));
  making.set(roomId, held);
  const link = await held;
  return { link, message: inviteMessage(link) };
};

export const joinCommand = (link: string): string => agentJoinCommand(link);

export const setAdmin = async (
  session: DeviceSession, roomId: string, deviceId: string, admin: boolean,
): Promise<RoomInfo> => {
  const room = (await session.requireClient().setAdmin(roomId, deviceId, admin)) as RoomInfo;
  await session.refreshRooms();
  return room;
};

/** Takes a member's device out of the room, as its admin; the texts it never sent there go back to its person. */
export const removeMember = async (session: DeviceSession, roomId: string, deviceId: string): Promise<void> => {
  await session.requireClient().removeMember(roomId, deviceId);
  await session.refreshRooms();
};

export const previewInvite = async (session: DeviceSession, link: string): Promise<InvitePreview> =>
  (await session.requireClient().previewInvite(link)) as InvitePreview;

export const requestJoin = async (session: DeviceSession, link: string): Promise<JoinPending> =>
  (await session.requireClient().join(link)) as JoinPending;

export const decide = async (
  session: DeviceSession, roomId: string, requestId: string, approve: boolean,
): Promise<void> => {
  const client = session.requireClient();
  await (approve ? client.approve(roomId, requestId) : client.reject(roomId, requestId));
  session.removePending(requestId);
  await session.refreshRooms();
};

/**
 * The SDK saves a read position or a typing state before it signals it. The signal itself is best effort: each
 * heartbeat repeats the read position and a typing state expires by itself, so one that cannot leave, such as
 * offline, is dropped.
 */
const signalled = (sending: Promise<unknown>): Promise<void> =>
  sending.then(() => undefined, (error: unknown) => console.warn('buccanet', error));

/** Marks a room read up to `seq`; the members who share theirs see how far the person read. */
export const markRead = async (session: DeviceSession, roomId: string, seq: number): Promise<void> => {
  await signalled(session.requireClient().markRead(roomId, seq));
  await session.refreshRooms();
};

/** Says whether a message is being typed; the SDK paces it. */
export const setTyping = (session: DeviceSession, roomId: string, active: boolean): Promise<void> =>
  signalled(session.requireClient().setTyping(roomId, active));

/** Says whether a voice message is being recorded, which members see apart from typing. */
export const setRecording = (session: DeviceSession, roomId: string, active: boolean): Promise<void> =>
  signalled(session.requireClient().setRecording(roomId, active));

export const readPrivacy = async (session: DeviceSession): Promise<Privacy> =>
  (await session.requireClient().privacy()) as Privacy;

export const savePrivacy = async (session: DeviceSession, privacy: Privacy): Promise<void> => {
  await session.requireClient().setPrivacy(privacy);
};
