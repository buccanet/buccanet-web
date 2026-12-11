/**
 * A room's loaded history as pure transitions: messages keyed by id, those the relay took in log order, those still
 * in the outbox after them in the order they were written, and ticks that only move forward.
 */

import type { ChatMessage, Delivery } from '@/sdk/types';

/** The order ticks move in; a failed message stands apart, since only the person moves it on. */
const RANK: Record<Delivery, number> = { failed: 0, pending: 0, sent: 1, delivered: 2, read: 3 };

/** Where a message sorts: by its seq once the relay took it, after every such message while it waits. */
const place = (message: ChatMessage): number => (message.seq > 0 ? message.seq : Number.POSITIVE_INFINITY);

/** Messages in log order, the outbox last in its own order; `Array.prototype.sort` keeps equal keys in place. */
const ordered = (messages: ChatMessage[]): ChatMessage[] => [...messages].sort((a, b) => place(a) - place(b));

/** The newer of two states of one message: a message the relay took never goes back to waiting in the outbox. */
const newer = (held: ChatMessage, next: ChatMessage): ChatMessage => {
  if (held.seq > 0 && next.seq === 0) {
    return held;
  }
  const heldRank = held.delivery ? RANK[held.delivery] : -1;
  const nextRank = next.delivery ? RANK[next.delivery] : -1;
  return held.seq === next.seq && heldRank > nextRank ? { ...next, delivery: held.delivery } : next;
};

/** Adds a message, or replaces the one of the same id with whichever of the two got further. */
export const upsertMessage = (messages: ChatMessage[], message: ChatMessage): ChatMessage[] => {
  const at = messages.findIndex((held) => held.id === message.id);
  if (at === -1) {
    return ordered([...messages, message]);
  }
  const merged = newer(messages[at] as ChatMessage, message);
  if (merged === messages[at]) {
    return messages;
  }
  const next = [...messages];
  next[at] = merged;
  return merged.seq === messages[at]?.seq ? next : ordered(next);
};

/** Older messages before the loaded ones, skipping any already held. */
export const prependMessages = (messages: ChatMessage[], older: ChatMessage[]): ChatMessage[] => {
  const held = new Set(messages.map((message) => message.id));
  return [...older.filter((message) => !held.has(message.id)), ...messages];
};

/** The newest page joined with the outbox and whatever arrived while the page loaded. */
export const mergeMessages = (page: ChatMessage[], outbox: ChatMessage[], arrived: ChatMessage[]): ChatMessage[] =>
  [...outbox, ...arrived].reduce(upsertMessage, ordered(page));

export const withoutMessage = (messages: ChatMessage[], id: string): ChatMessage[] =>
  messages.filter((message) => message.id !== id);

/** How far the other members reached, which moves the ticks of the person's messages. */
export interface Reached {
  deliveredSeq: number;
  readSeq: number;
}

const tickAt = (seq: number, reached: Reached): Delivery | null => {
  if (seq <= reached.readSeq) {
    return 'read';
  }
  return seq <= reached.deliveredSeq ? 'delivered' : null;
};

/** Moves the ticks of the person's messages up to what the members reached, never back. */
export const applyReached = (messages: ChatMessage[], reached: Reached): ChatMessage[] =>
  messages.map((message) => {
    const tick = message.own && message.seq > 0 && message.delivery ? tickAt(message.seq, reached) : null;
    if (!tick || !message.delivery || RANK[tick] <= RANK[message.delivery]) {
      return message;
    }
    return { ...message, delivery: tick };
  });

/** The seq the next older page starts before, or undefined when no message the relay took is loaded. */
export const oldestSeq = (messages: ChatMessage[]): number | undefined =>
  messages.find((message) => message.seq > 0)?.seq;

/** How far one attachment's bytes moved. */
export interface TransferStep {
  messageId: string;
  attachmentId: string;
  done: number;
  total: number;
}

/** Moves an attachment's progress in its message; the message keeps its place and everything else. */
export const applyTransfer = (messages: ChatMessage[], step: TransferStep): ChatMessage[] =>
  messages.map((message) => (message.id !== step.messageId ? message : {
    ...message,
    attachments: message.attachments?.map((attachment) => (attachment.id === step.attachmentId
      ? { ...attachment, done: step.done, total: step.total }
      : attachment)),
  }));
