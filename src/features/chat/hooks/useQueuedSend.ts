import { useRef, useState, type Dispatch, type SetStateAction } from 'react';

import type { ChatMessage } from '@/sdk/types';
import { useSession } from '@/sdk/useBuccanet';

import { queueText, setTyping } from '../actions';
import { conversationStrings } from '../constants/conversationStrings';

interface QueuedSendOptions {
  roomId: string;
  text: string;
  setText: Dispatch<SetStateAction<string>>;
  /** Takes each message the outbox saved, so its bubble shows at once. */
  onQueued: (message: ChatMessage) => void;
}

/**
 * Sends the field's text through the outbox: the field clears at once, the texts sent in a row are saved in that
 * order, and a text the outbox could not save comes back to an empty field with the reason.
 */
export const useQueuedSend = ({ roomId, text, setText, onQueued }: QueuedSendOptions) => {
  const session = useSession();
  const [error, setError] = useState<string | null>(null);
  const queue = useRef<Promise<void>>(Promise.resolve());
  const send = () => {
    if (!text.trim()) {
      return;
    }
    setText('');
    setError(null);
    void setTyping(session, roomId, false);
    queue.current = queue.current.then(() => queueText(session, roomId, text).then(onQueued, (cause: unknown) => {
      setText((current) => current || text);
      setError(conversationStrings.sendFailed(cause instanceof Error ? cause.message : String(cause)));
    }));
  };
  return { send, error };
};
