/**
 * The rows a conversation draws from its messages: a label at each change of day, the line where unread messages
 * start, the messages grouped by author, and what happened to the room on lines of their own. Pure, so the rows
 * are worked out again on any insertion.
 */

import { startOfDay } from '@/i18n/dates';
import type { ChatMessage } from '@/sdk/types';

/** A pause longer than this starts a new group, even for the same author. */
const GROUP_PAUSE_MS = 5 * 60_000;

export type TimelineRow =
  | { kind: 'older'; key: string }
  | { kind: 'day'; key: string; day: Date }
  | { kind: 'unread'; key: string }
  | { kind: 'message'; key: string; message: ChatMessage; startsGroup: boolean; endsGroup: boolean }
  | { kind: 'system'; key: string; message: ChatMessage };

interface RowOptions {
  /** Older messages remain to load above the first one. */
  moreBefore: boolean;
  /** The person had read up to this seq when the room opened; the unread line goes before the next text of others. */
  readSeqAtOpen: number | null;
}

const timeOf = (message: ChatMessage): number => new Date(message.at).getTime();

/** True when `message` cannot join the group of `previous`. */
const breaksGroup = (previous: ChatMessage | undefined, message: ChatMessage): boolean =>
  !previous
  || previous.senderDeviceId !== message.senderDeviceId
  || previous.shared !== message.shared
  || timeOf(message) - timeOf(previous) > GROUP_PAUSE_MS;

const isFirstUnread = (message: ChatMessage, readSeq: number | null, placed: boolean): boolean =>
  !placed && readSeq !== null && !message.own && !message.system && message.seq > readSeq;

const closeGroup = (row: TimelineRow | undefined): void => {
  if (row?.kind === 'message') {
    row.endsGroup = true;
  }
};

/** The rows of a conversation, oldest first, each with a key that stays the same across loads. */
export const timelineRows = (messages: ChatMessage[], { moreBefore, readSeqAtOpen }: RowOptions): TimelineRow[] => {
  const rows: TimelineRow[] = moreBefore ? [{ kind: 'older', key: 'older' }] : [];
  let previous: ChatMessage | undefined;
  let day = -1;
  let unreadPlaced = false;
  for (const message of messages) {
    const start = startOfDay(new Date(message.at));
    let separated = false;
    if (start.getTime() !== day) {
      day = start.getTime();
      rows.push({ kind: 'day', key: `day-${day}`, day: start });
      separated = true;
    }
    if (isFirstUnread(message, readSeqAtOpen, unreadPlaced)) {
      unreadPlaced = true;
      rows.push({ kind: 'unread', key: 'unread' });
      separated = true;
    }
    const last = rows.at(-1);
    if (message.system) {
      closeGroup(last);
      rows.push({ kind: 'system', key: message.id, message });
      previous = undefined;
      continue;
    }
    const startsGroup = separated || breaksGroup(previous, message);
    if (startsGroup) {
      closeGroup(last);
    }
    rows.push({ kind: 'message', key: message.id, message, startsGroup, endsGroup: false });
    previous = message;
  }
  closeGroup(rows.at(-1));
  return rows;
};

/** The index of the unread line, or -1 when the room opened read. */
export const unreadRowIndex = (rows: TimelineRow[]): number => rows.findIndex((row) => row.kind === 'unread');
