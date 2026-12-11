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

const messageOf = (cause: unknown): string => (cause instanceof Error ? cause.message : String(cause));

/** Prepares every picked item in turn, then puts one message that carries them all in the outbox. */
export const useMediaSend = ({ roomId, replyTo, onQueued }: SendOptions) => {
  const session = useSession();
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const send = async (items: PickedItem[], caption: string, hd: boolean): Promise<boolean> => {
    setError(null);
    setStatus(t.preparing);
    try {
      const drafts = [];
      for (const item of items) {
        drafts.push(await prepareDraft(item, hd, (share) => setStatus(t.transcoding(Math.round(share * 100)))));
      }
      onQueued(await queueMedia(session, roomId, caption, drafts, replyTo));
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
