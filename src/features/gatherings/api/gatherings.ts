/** Polls and events, through the SDK client of the device the page acts as. */

import type { EventInfo, RsvpAnswer } from '@/sdk/roomTypes';
import type { DeviceSession } from '@/sdk/session';
import type { ChatMessage } from '@/sdk/types';

const andRooms = async (session: DeviceSession, change: Promise<unknown>): Promise<ChatMessage> => {
  const message = (await change) as ChatMessage;
  void session.refreshRooms();
  return message;
};

/** Asks a poll of 2 to 12 options, one answer each unless `multiple`. */
export const queuePoll = (
  session: DeviceSession, roomId: string, poll: { question: string; options: string[]; multiple: boolean },
) => andRooms(session, session.requireClient().queuePoll(roomId, poll.question, poll.options, poll.multiple));

/** Answers a poll with the indexes chosen; none takes the answer back. */
export const vote = async (session: DeviceSession, roomId: string, messageId: string, choices: number[]) =>
  (await session.requireClient().vote(roomId, messageId, choices)) as ChatMessage;

export const closePoll = async (session: DeviceSession, roomId: string, messageId: string) =>
  (await session.requireClient().closePoll(roomId, messageId)) as ChatMessage;

export const queueEvent = (session: DeviceSession, roomId: string, event: EventInfo) =>
  andRooms(session, session.requireClient().queueEvent(roomId, event));

export const rsvp = async (session: DeviceSession, roomId: string, messageId: string, answer: RsvpAnswer) =>
  (await session.requireClient().rsvp(roomId, messageId, answer)) as ChatMessage;

/** Changes or cancels an event the person proposed. */
export const updateEvent = async (session: DeviceSession, roomId: string, messageId: string, event: EventInfo) =>
  (await session.requireClient().updateEvent(roomId, messageId, event)) as ChatMessage;
