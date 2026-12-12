import { useCallback, useEffect, useRef, useState } from 'react';

import type { MessageActions } from '@/sdk/messageTypes';
import type { ChatMessage } from '@/sdk/types';

/** The surface open over a conversation for its messages: one at a time. */
export type MessageSheet =
  | { kind: 'menu'; message: ChatMessage; anchor: DOMRect; actions: MessageActions }
  | { kind: 'emoji'; message: ChatMessage; anchor: DOMRect }
  | { kind: 'reactions'; message: ChatMessage }
  | { kind: 'info'; message: ChatMessage }
  | { kind: 'forward'; messages: ChatMessage[] }
  | { kind: 'delete'; messages: ChatMessage[] }
  | { kind: 'pin'; message: ChatMessage }
  | { kind: 'viewer'; message: ChatMessage; attachmentId: string }
  | { kind: 'pollQuestion'; message: ChatMessage };

/** How long a message the person jumped to glows. */
const GLOW_MS = 1600;

/** The messages the person picks, by id, in the order they stand in the conversation. */
export const useSelection = () => {
  const [selecting, setSelecting] = useState(false);
  const [selected, setSelected] = useState<ReadonlyMap<string, ChatMessage>>(new Map());
  const toggleSelected = useCallback((message: ChatMessage) => {
    setSelected((held) => {
      const next = new Map(held);
      if (!next.delete(message.id)) {
        next.set(message.id, message);
      }
      return next;
    });
  }, []);
  const start = useCallback((message: ChatMessage) => {
    setSelecting(true);
    setSelected(new Map([[message.id, message]]));
  }, []);
  const stop = useCallback(() => {
    setSelecting(false);
    setSelected(new Map());
  }, []);
  return { selecting, selected, toggleSelected, start, stop };
};

export type Selection = ReturnType<typeof useSelection>;

/** The message just jumped to, which glows for a moment. */
export const useHighlight = () => {
  const [highlight, setHighlight] = useState<string | null>(null);
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const glow = useCallback((id: string) => {
    window.clearTimeout(timer.current);
    setHighlight(id);
    timer.current = window.setTimeout(() => setHighlight(null), GLOW_MS);
  }, []);
  return { highlight, glow };
};

/** Messages the person deleted for themselves a moment ago, which Undo brings back. */
export interface UndoDelete {
  messages: ChatMessage[];
}

/** Oldest first, as the conversation shows them. */
export const inOrder = (messages: Iterable<ChatMessage>): ChatMessage[] =>
  [...messages].sort((a, b) => (a.seq || Number.MAX_SAFE_INTEGER) - (b.seq || Number.MAX_SAFE_INTEGER));

/** The text a copy of several messages gives: each message on its own lines, oldest first, with its author. */
export const copiedText = (messages: ChatMessage[], you: string): string => {
  if (messages.length === 1) {
    return messages[0]?.text ?? '';
  }
  return inOrder(messages).map((message) => `${message.own ? you : message.authorName}: ${message.text}`).join('\n');
};
