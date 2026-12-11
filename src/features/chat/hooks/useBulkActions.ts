import { useCallback, useEffect, useState } from 'react';

import { common } from '@/i18n/common';
import type { DeviceSession } from '@/sdk/session';
import type { MessageActions } from '@/sdk/messageTypes';
import type { ChatMessage } from '@/sdk/types';
import { useSession } from '@/sdk/useBuccanet';

import * as changes from '../api/changes';
import { messageStrings } from '../constants/messageStrings';
import { copiedText, inOrder } from './useMessageSheets';
import type { Timeline } from './useTimeline';

/** The messages among `messages` that allow `action` now, oldest first. */
const allowing = async (
  session: DeviceSession, messages: ChatMessage[], action: keyof MessageActions,
): Promise<ChatMessage[]> => {
  const actions = await Promise.all(messages.map((message) =>
    changes.messageActions(session, message.roomId, message.id)));
  return inOrder(messages.filter((_, index) => actions[index]?.[action]));
};

/** How many of the messages may be deleted for everyone now, once known. */
export const useDeletableForEveryone = (messages: ChatMessage[]): number | null => {
  const session = useSession();
  const [count, setCount] = useState<number | null>(null);
  useEffect(() => {
    let current = true;
    void allowing(session, messages, 'deleteForEveryone').then((allowed) => current && setCount(allowed.length));
    return () => {
      current = false;
    };
  }, [session, messages]);
  return count;
};

/**
 * What the person does to one or several messages at once: forward, copy, star, pin and delete for everyone, each
 * acting only on the messages that allow it, and saying what stayed out.
 */
export const useBulkActions = (roomId: string, timeline: Timeline) => {
  const session = useSession();
  const forward = useCallback(async (messages: ChatMessage[], roomIds: string[]) => {
    const allowed = await allowing(session, messages, 'forward');
    for (const message of allowed) {
      await changes.forwardMessage(session, roomId, message.id, roomIds);
    }
    const skipped = messages.length - allowed.length;
    const said = skipped > 0 ? messageStrings.forwardSkipped(skipped) : messageStrings.forwardDone(roomIds.length);
    session.showNotice(said);
  }, [session, roomId]);
  const copy = useCallback(async (messages: ChatMessage[]) => {
    const allowed = await allowing(session, messages, 'copy');
    await navigator.clipboard.writeText(copiedText(allowed, common.you));
    session.showNotice(messageStrings.copied);
  }, [session]);
  const star = useCallback(async (messages: ChatMessage[]) => {
    const starring = messages.some((message) => !message.starred);
    const changed = await Promise.all(messages.filter((message) => message.seq > 0 && !message.deleted)
      .map((message) => changes.setStarred(session, roomId, message.id, starring)));
    changed.forEach(timeline.put);
  }, [session, roomId, timeline]);
  const deleteForEveryone = useCallback(async (messages: ChatMessage[]) => {
    const allowed = await allowing(session, messages, 'deleteForEveryone');
    await Promise.all(allowed.map((message) => changes.deleteForEveryone(session, roomId, message.id)));
    // A text still in the outbox is simply not sent, so it leaves the conversation.
    allowed.filter((message) => message.seq === 0).forEach((message) => timeline.remove(message.id));
  }, [session, roomId, timeline]);
  const pin = useCallback(async (message: ChatMessage, durationMs: number) => {
    timeline.put(await changes.pinMessage(session, roomId, message.id, durationMs));
  }, [session, roomId, timeline]);
  return { forward, copy, star, deleteForEveryone, pin };
};

export type BulkActions = ReturnType<typeof useBulkActions>;
