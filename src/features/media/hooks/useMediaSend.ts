import { useState } from 'react';

import type { ChatMessage } from '@/sdk/types';
import { useSession } from '@/sdk/useBuccanet';

import { queueMedia } from '../api/media';
import { mediaStrings as t } from '../constants/mediaStrings';
import { prepareDraft, type PickedItem } from '../utils/prepare';

interface SendOptions {
  roomId: string;
  replyTo?: string;
  onQueued: (message: ChatMessage) => void;
}

/**
 * The messages the picked items go in: one message for them all when only the first item has words or every item
 * has the same, else one message per item with its own caption, in the order picked. Pure.
 */
export const messagesOf = (items: PickedItem[]): { caption: string; items: PickedItem[] }[] => {
  const [first, ...rest] = items.map((item) => item.caption.trim());
  if (rest.every((caption) => caption === '' || caption === first)) {
    return [{ caption: first ?? '', items }];
  }
  return items.map((item) => ({ caption: item.caption.trim(), items: [item] }));
};

const messageOf = (cause: unknown): string => (cause instanceof Error ? cause.message : String(cause));

/** Prepares every picked item in turn, then puts the messages that carry them in the outbox. */
export const useMediaSend = ({ roomId, replyTo, onQueued }: SendOptions) => {
  const session = useSession();
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const send = async (items: PickedItem[], hd: boolean): Promise<boolean> => {
    setError(null);
    setStatus(t.preparing);
    try {
      for (const group of messagesOf(items)) {
        const drafts = [];
        for (const item of group.items) {
          drafts.push(await prepareDraft(item, hd, (share) => setStatus(t.transcoding(Math.round(share * 100)))));
        }
        onQueued(await queueMedia(session, roomId, group.caption, drafts, replyTo));
      }
      return true;
    } catch (cause) {
      setError(messageOf(cause));
      return false;
    } finally {
      setStatus(null);
    }
  };
  return { send, status, error };
};
