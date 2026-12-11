import { useRef, useState, type Dispatch, type SetStateAction } from 'react';

import type { DeviceSession } from '@/sdk/session';
import type { ChatMessage } from '@/sdk/types';
import { useSession } from '@/sdk/useBuccanet';

import { queueText, setTyping } from '../actions';
import { editMessage, queueReply } from '../api/changes';
import { conversationStrings } from '../constants/conversationStrings';
import type { ComposerMode } from './useComposerMode';

interface QueuedSendOptions {
  roomId: string;
  text: string;
  setText: Dispatch<SetStateAction<string>>;
  /** Takes each message the outbox saved, so its bubble shows at once. */
  onQueued: (message: ChatMessage) => void;
  /** A reply or an edit in progress, which the send carries out and then ends. */
  mode: ComposerMode | null;
  /** Ends the mode once sent, and puts it back when the send fails. */
  setMode: (mode: ComposerMode | null) => void;
}

/** The SDK call that sends the field's text in the composer's mode. */
const sendIn = (session: DeviceSession, roomId: string, text: string, mode: ComposerMode | null) => {
  if (mode?.kind === 'reply') {
    return queueReply(session, roomId, text, mode.message.id);
  }
  if (mode?.kind === 'edit') {
    return editMessage(session, roomId, mode.message.id, text);
  }
  return queueText(session, roomId, text);
};

/**
 * Sends the field's text through the outbox: the field clears at once, the texts sent in a row are saved in that
 * order, and a text the outbox could not save comes back to an empty field with the reason, in its mode. A reply
 * quotes its message, and an edit replaces the text of the person's message; an edit that changes nothing ends.
 */
export const useQueuedSend = ({ roomId, text, setText, onQueued, mode, setMode }: QueuedSendOptions) => {
  const session = useSession();
  const [error, setError] = useState<string | null>(null);
  const queue = useRef<Promise<void>>(Promise.resolve());
  const send = () => {
    if (!text.trim()) {
      return;
    }
    setText('');
    setError(null);
    setMode(null);
    void setTyping(session, roomId, false);
    if (mode?.kind === 'edit' && mode.message.text === text) {
      return;
    }
    queue.current = queue.current.then(() => sendIn(session, roomId, text, mode).then(onQueued, (cause: unknown) => {
      setText((current) => current || text);
      setMode(mode);
      setError(conversationStrings.sendFailed(cause instanceof Error ? cause.message : String(cause)));
    }));
  };
  return { send, error };
};
