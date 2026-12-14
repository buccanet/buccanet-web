import { useCallback, useEffect, useRef } from 'react';

import { useSession } from '@/sdk/useBuccanet';

import { saveDraft } from '../actions';

/** The pause in typing after which the draft is kept. */
const DRAFT_PAUSE_MS = 400;

interface Draft {
  text: string;
  replyTo: string | undefined;
}

/**
 * Keeps the room's draft and the message it answers: the text once typing pauses, the reply at once when the person
 * picks or drops it, and whatever waits when the room closes, so a reload or another room never loses either.
 * Sending clears the draft in the SDK, as the send's own step: `sending` says so before the field empties, so no
 * save of the emptied field runs ahead of the send and takes the quote it carries, such as a private reply's.
 */
export const useDraft = (roomId: string, text: string, replyTo: string | undefined) => {
  const session = useSession();
  const saved = useRef<Draft>({ text, replyTo });
  const pending = useRef<Draft | null>(null);
  const save = useRef((draft: Draft) => {
    saved.current = draft;
    pending.current = null;
    void saveDraft(session, roomId, draft.text, draft.replyTo);
  });

  useEffect(() => {
    const draft = { text, replyTo };
    if (replyTo !== saved.current.replyTo) {
      save.current(draft);
      return undefined;
    }
    if (text === saved.current.text) {
      pending.current = null;
      return undefined;
    }
    pending.current = draft;
    const timer = window.setTimeout(() => save.current(draft), DRAFT_PAUSE_MS);
    return () => window.clearTimeout(timer);
  }, [text, replyTo]);

  useEffect(() => () => {
    if (pending.current !== null) {
      save.current(pending.current);
    }
  }, []);

  const sending = useCallback(() => {
    saved.current = { text: '', replyTo: undefined };
    pending.current = null;
  }, []);
  return { sending };
};
