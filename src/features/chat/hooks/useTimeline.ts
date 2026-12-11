import { useCallback, useEffect, useLayoutEffect, useReducer, useRef } from 'react';

import type { DeviceSession } from '@/sdk/session';
import type { ChatMessage, ClientEvent, MessagePage } from '@/sdk/types';
import { useSession } from '@/sdk/useBuccanet';

import { readOutbox, readPage } from '../actions';
import { messagesAfter, messageWindow } from '../api/changes';
import {
  applyReached, applyTransfer, mergeMessages, oldestSeq, prependMessages, upsertMessage, withoutMessage, type Reached,
  type TransferStep,
} from '../utils/timeline';

/** Messages read per page as the person scrolls up. */
export const PAGE_SIZE = 50;
/** The most a first page holds, as the SDK bounds a page, so an opening at the first unread finds it. */
const FIRST_PAGE_MAX = 200;
/** Messages shown above the first unread one when a room opens there. */
const CONTEXT_ABOVE_UNREAD = 10;
/** Messages read on each side of a message the person jumps to. */
const JUMP_RADIUS = 25;

export interface TimelineState {
  messages: ChatMessage[];
  /** Older messages remain before the first one loaded. */
  moreBefore: boolean;
  /** The first page arrived. */
  ready: boolean;
  /** The last change put messages before the loaded ones, which the list keeps in place. */
  prepended: boolean;
  loadingOlder: boolean;
  /** Newer messages remain after the last one loaded, after a jump into older history. */
  moreAfter: boolean;
  /** The message the view jumped to, which it scrolls to and highlights; `at` tells two jumps to it apart. */
  target: { id: string; at: number } | null;
}

type Action =
  | { type: 'opened'; page: MessagePage; outbox: ChatMessage[] }
  | { type: 'olderLoading' }
  | { type: 'older'; page: MessagePage }
  | { type: 'upsert'; message: ChatMessage }
  | { type: 'remove'; id: string }
  | { type: 'removeMany'; ids: string[] }
  | { type: 'reached'; reached: Reached }
  | { type: 'transfer'; step: TransferStep }
  | { type: 'jumped'; page: MessagePage; moreAfter: boolean; id: string }
  | { type: 'newer'; messages: ChatMessage[]; moreAfter: boolean; outbox: ChatMessage[] };

const INITIAL: TimelineState = {
  messages: [], moreBefore: false, ready: false, prepended: false, loadingOlder: false, moreAfter: false, target: null,
};

/** A message that would leave a gap after the loaded ones while newer messages remain unread. */
const beyondLoaded = (state: TimelineState, message: ChatMessage): boolean =>
  state.moreAfter && !state.messages.some((held) => held.id === message.id);

const reduceJumps = (state: TimelineState, action: Extract<Action, { type: 'jumped' | 'newer' }>): TimelineState => {
  if (action.type === 'jumped') {
    const target = { id: action.id, at: Date.now() };
    return { ...state, messages: action.page.messages, moreBefore: action.page.moreBefore, moreAfter: action.moreAfter,
      target, prepended: false, ready: true };
  }
  const arrived = action.moreAfter ? action.messages : [...action.messages, ...action.outbox];
  return { ...state, messages: arrived.reduce(upsertMessage, state.messages), moreAfter: action.moreAfter,
    prepended: false };
};

const reduce = (state: TimelineState, action: Action): TimelineState => {
  switch (action.type) {
    case 'opened': {
      const messages = mergeMessages(action.page.messages, action.outbox, state.moreAfter ? [] : state.messages);
      return {
        ...state, messages, moreBefore: action.page.moreBefore, ready: true, prepended: false, moreAfter: false,
      };
    }
    case 'olderLoading':
      return { ...state, loadingOlder: true, prepended: false };
    case 'older': {
      const messages = prependMessages(state.messages, action.page.messages);
      return { ...state, messages, moreBefore: action.page.moreBefore, prepended: true, loadingOlder: false };
    }
    case 'upsert':
      return beyondLoaded(state, action.message)
        ? state
        : { ...state, messages: upsertMessage(state.messages, action.message), prepended: false };
    case 'remove':
      return { ...state, messages: withoutMessage(state.messages, action.id), prepended: false };
    case 'removeMany':
      return { ...state, messages: action.ids.reduce(withoutMessage, state.messages), prepended: false };
    case 'reached':
      return { ...state, messages: applyReached(state.messages, action.reached), prepended: false };
    case 'transfer':
      return { ...state, messages: applyTransfer(state.messages, action.step), prepended: false };
    case 'jumped':
    case 'newer':
      return reduceJumps(state, action);
  }
};

/** The events that replace a message of this room in place: a new text, the outbox's progress, a change. */
const REPLACING = new Set<ClientEvent['type']>(['message', 'outgoing', 'messageUpdated']);

/** The action a device event brings to the room's timeline, if it concerns this room. */
const actionOf = (event: ClientEvent, roomId: string): Action | null => {
  if (REPLACING.has(event.type) && 'message' in event && typeof event.message === 'object'
    && event.message.roomId === roomId) {
    return { type: 'upsert', message: event.message };
  }
  if (event.type === 'transfer' && event.roomId === roomId) {
    return { type: 'transfer', step: event };
  }
  if (event.type === 'messagesRemoved' && event.roomId === roomId) {
    return { type: 'removeMany', ids: event.ids };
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
  const jumps = useJumps(session, roomId, latest, dispatch);

  return { ...state, loadOlder, put, remove, ...jumps };
};

type Latest = { current: TimelineState };

/**
 * Jumps into history and back: a jump loads the page around a message unless it is loaded, reading on loads the
 * messages after the last one shown, and the way back to the latest opens the newest page again.
 */
const useJumps = (session: DeviceSession, roomId: string, latest: Latest, dispatch: (action: Action) => void) => {
  /** Resolves false when the device no longer holds the message. */
  const jumpTo = useCallback(async (id: string): Promise<boolean> => {
    if (latest.current.messages.some((message) => message.id === id)) {
      dispatch({ type: 'jumped', page: { messages: latest.current.messages, moreBefore: latest.current.moreBefore },
        moreAfter: latest.current.moreAfter, id });
      return true;
    }
    const page = await messageWindow(session, roomId, id, JUMP_RADIUS);
    if (!page) {
      return false;
    }
    const lastSeq = page.messages.at(-1)?.seq ?? 0;
    const newer = await messagesAfter(session, roomId, lastSeq);
    dispatch({ type: 'jumped', page, moreAfter: newer.length > 0, id });
    return true;
  }, [session, roomId, latest, dispatch]);

  const loadNewer = useCallback(async () => {
    const { moreAfter, messages } = latest.current;
    const lastSeq = messages.findLast((message) => message.seq > 0)?.seq;
    if (!moreAfter || lastSeq === undefined) {
      return;
    }
    const [newer, outbox] = await Promise.all([messagesAfter(session, roomId, lastSeq), readOutbox(session, roomId)]);
    dispatch({ type: 'newer', messages: newer.slice(0, PAGE_SIZE), moreAfter: newer.length > PAGE_SIZE, outbox });
  }, [session, roomId, latest, dispatch]);

  const toNewest = useCallback(async () => {
    dispatch(await openRoom(session, roomId, 0));
  }, [session, roomId, dispatch]);

  return { jumpTo, loadNewer, toNewest };
};

export type Timeline = ReturnType<typeof useTimeline>;
