import { useEffect, useRef } from 'react';

import { useSession } from '@/sdk/useBuccanet';

import { saveDraft } from '../actions';

/** The pause in typing after which the draft is kept. */
const DRAFT_PAUSE_MS = 400;

/**
 * Keeps the room's draft as the person writes it, once typing pauses, and at once when the room closes, so a reload
 * or another room never loses it. Sending clears the draft in the SDK.
 */
export const useDraft = (roomId: string, text: string): void => {
  const session = useSession();
  const saved = useRef(text);
  const pending = useRef<string | null>(null);

  useEffect(() => {
    if (text === saved.current) {
      pending.current = null;
      return undefined;
    }
    pending.current = text;
    const timer = window.setTimeout(() => {
      saved.current = text;
      pending.current = null;
      void saveDraft(session, roomId, text);
    }, DRAFT_PAUSE_MS);
    return () => window.clearTimeout(timer);
  }, [session, roomId, text]);

  useEffect(() => () => {
    if (pending.current !== null) {
      void saveDraft(session, roomId, pending.current);
    }
  }, [session, roomId]);
};
