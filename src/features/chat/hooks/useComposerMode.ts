import { useCallback, useEffect, useState } from 'react';

import type { ChatMessage, ClientEvent } from '@/sdk/types';
import { useSession } from '@/sdk/useBuccanet';

import { messageStrings } from '../constants/messageStrings';

/**
 * What the composer writes besides a new text: a reply to a message, or a new text for a message of the person.
 * An edit carries the text the field starts from and, after a refusal, why the edit came back.
 */
export type ComposerMode =
  | { kind: 'reply'; message: ChatMessage }
  | { kind: 'edit'; message: ChatMessage; text: string; refused?: string };

type RefusedEdit = Extract<ClientEvent, { type: 'changeRefused' }>;

/** A refusal of an edit in this room that carries the edit's text, which goes back to the composer. */
const refusedEdit = (event: ClientEvent, roomId: string): RefusedEdit | null =>
  event.type === 'changeRefused' && event.roomId === roomId && event.change === 'edit' && event.text !== null
    ? event
    : null;

/**
 * The composer's mode in one room. Replying and editing exclude each other; a refused edit puts its text back in the
 * composer in editing mode and says why.
 */
export const useComposerMode = (roomId: string, findMessage: (id: string) => ChatMessage | undefined) => {
  const session = useSession();
  const [mode, setMode] = useState<ComposerMode | null>(null);
  const reply = useCallback((message: ChatMessage) => setMode({ kind: 'reply', message }), []);
  const edit = useCallback((message: ChatMessage) => setMode({ kind: 'edit', message, text: message.text }), []);
  const end = useCallback(() => setMode(null), []);

  useEffect(() => session.listen((event) => {
    const refused = refusedEdit(event, roomId);
    const message = refused ? findMessage(refused.messageId) : undefined;
    if (refused && message) {
      setMode({ kind: 'edit', message, text: refused.text ?? '', refused: messageStrings.editRefused(refused.reason) });
    }
  }), [session, roomId, findMessage]);

  return { mode, setMode, reply, edit, end };
};

export type ComposerModeState = ReturnType<typeof useComposerMode>;
