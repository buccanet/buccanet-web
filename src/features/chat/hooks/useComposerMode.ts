import { useCallback, useEffect, useState, type Dispatch, type SetStateAction } from 'react';

import type { ChatMessage, ClientEvent, Quote } from '@/sdk/types';
import { useSession } from '@/sdk/useBuccanet';

import { messageStrings } from '../constants/messageStrings';

/**
 * What the composer writes besides a new text: a reply, which quotes the message it answers, or a new text for a
 * message of the person. An edit carries the text the field starts from and, after a refusal, why the edit came back.
 */
export type ComposerMode =
  | { kind: 'reply'; quote: Quote }
  | { kind: 'edit'; message: ChatMessage; text: string; refused?: string };

type RefusedEdit = Extract<ClientEvent, { type: 'changeRefused' }>;

/** A refusal of an edit in this room that carries the edit's text, which goes back to the composer. */
const refusedEdit = (event: ClientEvent, roomId: string): RefusedEdit | null =>
  event.type === 'changeRefused' && event.roomId === roomId && event.change === 'edit' && event.text !== null
    ? event
    : null;

/** The quote of a message the person picks to answer, as the reply bar and the draft keep it. */
const quoteOf = (message: ChatMessage): Quote => ({
  id: message.id,
  authorName: message.authorName,
  excerpt: message.text.replace(/\s+/g, ' ').trim(),
  available: true,
  deleted: Boolean(message.deleted),
  own: message.own,
});

/**
 * Keeps the reply bar's quote as the device knows it now: the draft's reply, as the core reads it again, says when
 * the answered message was deleted or left the device meanwhile.
 */
const useFreshQuote = (draftReply: Quote | null, setMode: Dispatch<SetStateAction<ComposerMode | null>>) => {
  useEffect(() => {
    if (draftReply) {
      setMode((mode) => (mode?.kind === 'reply' && mode.quote.id === draftReply.id
        ? { ...mode, quote: draftReply }
        : mode));
    }
  }, [draftReply?.id, draftReply?.deleted, draftReply?.available]);
};

/**
 * The composer's mode in one room, which opens on the reply its draft kept. Replying and editing exclude each other;
 * a refused edit puts its text back in the composer in editing mode and says why.
 */
export const useComposerMode = (
  roomId: string, findMessage: (id: string) => ChatMessage | undefined, draftReply: Quote | null,
) => {
  const session = useSession();
  const [mode, setMode] = useState<ComposerMode | null>(
    () => (draftReply ? { kind: 'reply', quote: draftReply } : null),
  );
  useFreshQuote(draftReply, setMode);
  const reply = useCallback((message: ChatMessage) => setMode({ kind: 'reply', quote: quoteOf(message) }), []);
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
