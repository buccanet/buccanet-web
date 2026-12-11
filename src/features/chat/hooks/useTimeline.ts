import { useCallback, useEffect, useLayoutEffect, useReducer, useRef } from 'react';

import type { DeviceSession } from '@/sdk/session';
import type { ChatMessage, ClientEvent, MessagePage } from '@/sdk/types';
import { useSession } from '@/sdk/useBuccanet';

import { readOutbox, readPage } from '../actions';
import {
  applyReached, mergeMessages, oldestSeq, prependMessages, upsertMessage, withoutMessage, type Reached,
} from '../utils/timeline';

/** Messages read per page as the person scrolls up. */
export const PAGE_SIZE = 50;
/** The most a first page holds, as the SDK bounds a page, so an opening at the first unread finds it. */
const FIRST_PAGE_MAX = 200;
/** Messages shown above the first unread one when a room opens there. */
const CONTEXT_ABOVE_UNREAD = 10;

export interface TimelineState {
  messages: ChatMessage[];
  /** Older messages remain before the first one loaded. */
  moreBefore: boolean;
  /** The first page arrived. */
  ready: boolean;
  /** The last change put messages before the loaded ones, which the list keeps in place. */
  prepended: boolean;
  loadingOlder: boolean;
}

type Action =
  | { type: 'opened'; page: MessagePage; outbox: ChatMessage[] }
  | { type: 'olderLoading' }
  | { type: 'older'; page: MessagePage }
  | { type: 'upsert'; message: ChatMessage }
  | { type: 'remove'; id: string }
  | { type: 'reached'; reached: Reached };

const INITIAL: TimelineState = { messages: [], moreBefore: false, ready: false, prepended: false, loadingOlder: false };

const reduce = (state: TimelineState, action: Action): TimelineState => {
  switch (action.type) {
    case 'opened': {
      const messages = mergeMessages(action.page.messages, action.outbox, state.messages);
      return { ...state, messages, moreBefore: action.page.moreBefore, ready: true, prepended: false };
    }
    case 'olderLoading':
      return { ...state, loadingOlder: true, prepended: false };
    case 'older': {
      const messages = prependMessages(state.messages, action.page.messages);
      return { ...state, messages, moreBefore: action.page.moreBefore, prepended: true, loadingOlder: false };
    }
    case 'upsert':
      return { ...state, messages: upsertMessage(state.messages, action.message), prepended: false };
    case 'remove':
      return { ...state, messages: withoutMessage(state.messages, action.id), prepended: false };
    case 'reached':
      return { ...state, messages: applyReached(state.messages, action.reached), prepended: false };
  }
};

/** The action a device event brings to the room's timeline, if it concerns this room. */
const actionOf = (event: ClientEvent, roomId: string): Action | null => {
  if ((event.type === 'message' || event.type === 'outgoing') && event.message.roomId === roomId) {
    return { type: 'upsert', message: event.message };
  }
  if (event.type === 'delivery' && event.roomId === roomId) {
    return { type: 'reached', reached: { deliveredSeq: event.deliveredSeq, readSeq: event.readSeq } };
  }
  return null;
};

/** The first page: the newest messages, reaching back to a little before the first unread one. */
const openRoom = async (session: DeviceSession, roomId: string, unread: number) => {
  const limit = Math.min(FIRST_PAGE_MAX, Math.max(PAGE_SIZE, unread + CONTEXT_ABOVE_UNREAD));
  const [page, outbox] = await Promise.all([readPage(session, roomId, undefined, limit), readOutbox(session, roomId)]);
  return { type: 'opened', page, outbox } as const;
};

/**
 * One room's history a page at a time: the newest page and the outbox when it opens, older pages on demand, and the
 * device's events kept in as they come: new messages, the outbox's progress and the members' ticks.
 */
export const useTimeline = (roomId: string, unreadAtOpen: number) => {
  const session = useSession();
  const [state, dispatch] = useReducer(reduce, INITIAL);
  const latest = useRef(state);
  /** The unread count sizes the first page only; a later count does not open the room again. */
  const unreadAtStart = useRef(unreadAtOpen);
  useLayoutEffect(() => {
    latest.current = state;
  });

  useEffect(() => {
    const stop = session.listen((event) => {
      const action = actionOf(event, roomId);
      if (action) {
        dispatch(action);
      }
      if (event.type === 'historyImported' && event.roomId === roomId) {
        void openRoom(session, roomId, 0).then(dispatch);
      }
    });
    void openRoom(session, roomId, unreadAtStart.current).then(dispatch);
    return stop;
  }, [session, roomId]);

  const loadOlder = useCallback(async () => {
    const { moreBefore, loadingOlder, messages } = latest.current;
    const before = oldestSeq(messages);
    if (!moreBefore || loadingOlder || before === undefined) {
      return;
    }
    dispatch({ type: 'olderLoading' });
    dispatch({ type: 'older', page: await readPage(session, roomId, before, PAGE_SIZE) });
  }, [session, roomId]);

  const put = useCallback((message: ChatMessage) => dispatch({ type: 'upsert', message }), []);
  const remove = useCallback((id: string) => dispatch({ type: 'remove', id }), []);

  return { ...state, loadOlder, put, remove };
};

export type Timeline = ReturnType<typeof useTimeline>;
