import { useCallback, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import type { VirtualizerHandle } from 'virtua';

import type { TimelineRow } from '../utils/timelineRows';

/** Within this distance of the foot, the reader counts as reading the latest messages. */
const AT_BOTTOM_PX = 48;
/** Within this distance of the top, the page before is read. */
const LOAD_OLDER_PX = 600;

interface ScrollOptions {
  /** The scrolling element, whose foot holds room for who types below the last message. */
  scroller: RefObject<HTMLDivElement | null>;
  rows: TimelineRow[];
  /** The first page arrived, so the room can be placed where it opens; nothing older loads before that. */
  ready: boolean;
  moreBefore: boolean;
  loadOlder: () => Promise<void>;
  /** Newer messages remain after the last one loaded, read as the reader nears the foot. */
  moreAfter: boolean;
  loadNewer: () => Promise<void>;
  /** The message the view jumped to. */
  target: { id: string; at: number } | null;
}

const lastMessageKey = (rows: TimelineRow[]): string | undefined => rows.findLast((row) => row.kind === 'message')?.key;

/** The messages of others after the row of `key`, which arrived while the reader was elsewhere. */
const arrivedAfter = (rows: TimelineRow[], key: string | undefined): TimelineRow[] => {
  const from = key === undefined ? -1 : rows.findIndex((row) => row.key === key);
  return rows.slice(from + 1).filter((row) => row.kind === 'message');
};

const ownJustWritten = (rows: TimelineRow[]): boolean =>
  rows.some((row) => row.kind === 'message' && row.message.own && row.message.delivery === 'pending');

/** Opens at the unread line when there is one, else at the latest message. */
const placeAtOpen = (rows: TimelineRow[], list: VirtualizerHandle | null, toLatest: () => void): void => {
  const unread = rows.findIndex((row) => row.kind === 'unread');
  if (unread === -1) {
    toLatest();
  } else {
    list?.scrollToIndex(unread, { align: 'start' });
  }
};

const nearFoot = (element: HTMLElement): boolean =>
  element.scrollTop + element.clientHeight >= element.scrollHeight - AT_BOTTOM_PX;

/** Scrolls to the foot of the scroller, past the last row, and again on the next frame once new rows are measured. */
const useToLatest = (scroller: RefObject<HTMLDivElement | null>, clearUnseen: () => void) =>
  useCallback((smooth = false) => {
    const behavior = smooth ? 'smooth' : 'instant';
    const foot = () => scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior });
    foot();
    requestAnimationFrame(foot);
    clearUnseen();
  }, [scroller, clearUnseen]);

interface FillOptions extends Pick<ScrollOptions, 'scroller' | 'rows' | 'moreBefore' | 'loadOlder'> {
  placed: RefObject<boolean>;
}

/** A page that does not fill the view leaves nothing to scroll, so the page before loads without a scroll. */
const useFillView = ({ scroller, rows, placed, moreBefore, loadOlder }: FillOptions): void => {
  useLayoutEffect(() => {
    const element = scroller.current;
    if (placed.current && moreBefore && element && element.scrollHeight <= element.clientHeight) {
      void loadOlder();
    }
  }, [scroller, rows, placed, moreBefore, loadOlder]);
};

/** Rows measured after a jump to the foot grow the list; a reader at the foot stays there. */
const useStayAtFoot = (scroller: RefObject<HTMLDivElement | null>, atBottom: RefObject<boolean>) =>
  useCallback(() => {
    const element = scroller.current;
    if (element && atBottom.current) {
      element.scrollTop = element.scrollHeight;
    }
  }, [scroller, atBottom]);

/**
 * The conversation's own height changes when a phone's keyboard opens or closes, or the window resizes: a reader at
 * the foot stays at the latest message, and one reading older messages keeps the top row where it stands.
 */
const useFootOnResize = (scroller: RefObject<HTMLDivElement | null>, stayAtFoot: () => void): void => {
  useLayoutEffect(() => {
    const element = scroller.current;
    if (!element) {
      return undefined;
    }
    const observer = new ResizeObserver(stayAtFoot);
    observer.observe(element);
    return () => observer.disconnect();
  }, [scroller, stayAtFoot]);
};

interface PlaceOptions {
  rows: TimelineRow[];
  ready: boolean;
  target: ScrollOptions['target'];
  list: RefObject<VirtualizerHandle | null>;
  placed: RefObject<boolean>;
  atBottom: RefObject<boolean>;
  toLatest: () => void;
  countUnseen: (count: number) => void;
}

/**
 * Places the list as rows change: at a message the person jumped to, at the first unread or the latest one when the
 * room opens, at the foot for new messages while the reader is there or just wrote, and counts the others.
 */
const usePlacement = ({ rows, ready, target, list, placed, atBottom, toLatest, countUnseen }: PlaceOptions) => {
  const lastKey = useRef<string | undefined>(undefined);
  const jumped = useRef<number | null>(null);
  useLayoutEffect(() => {
    if (!ready || rows.length === 0) {
      return;
    }
    const arrived = arrivedAfter(rows, lastKey.current);
    lastKey.current = lastMessageKey(rows);
    if (target && jumped.current !== target.at) {
      jumped.current = target.at;
      placed.current = true;
      atBottom.current = false;
      list.current?.scrollToIndex(Math.max(0, rows.findIndex((row) => row.key === target.id)), { align: 'center' });
    } else if (!placed.current) {
      placed.current = true;
      placeAtOpen(rows, list.current, toLatest);
    } else if (arrived.length > 0 && (atBottom.current || ownJustWritten(arrived))) {
      toLatest();
    } else if (arrived.length > 0) {
      countUnseen(arrived.filter((row) => row.kind === 'message' && !row.message.own).length);
    }
  }, [rows, ready, toLatest, target, list, placed, atBottom, countUnseen]);
};

/**
 * Where the conversation stands: it opens at the first unread message or at the latest one, follows new messages
 * while the reader is at the foot, leaves the reader in place while they read older ones and counts what arrives,
 * reads the page before as the reader nears the top, and after a jump the page after as the reader nears the foot.
 */
export const useConversationScroll = (options: ScrollOptions) => {
  const { scroller, rows, ready, moreBefore, loadOlder, moreAfter, loadNewer, target } = options;
  const list = useRef<VirtualizerHandle>(null);
  const placed = useRef(false);
  const atBottom = useRef(true);
  const [following, setFollowing] = useState(true);
  const [unseen, setUnseen] = useState(0);
  const toLatest = useToLatest(scroller, useCallback(() => setUnseen(0), []));
  const countUnseen = useCallback((count: number) => setUnseen((held) => held + count), []);
  usePlacement({ rows, ready, target, list, placed, atBottom, toLatest, countUnseen });
  useFillView({ scroller, rows, placed, moreBefore, loadOlder });
  const stayAtFoot = useStayAtFoot(scroller, atBottom);
  useFootOnResize(scroller, stayAtFoot);

  const onScroll = useCallback((offset: number) => {
    const element = scroller.current;
    if (!element) {
      return;
    }
    atBottom.current = nearFoot(element);
    setFollowing(atBottom.current && !moreAfter);
    if (atBottom.current) {
      setUnseen(0);
    }
    if (placed.current && moreBefore && offset < LOAD_OLDER_PX) {
      void loadOlder();
    }
    if (moreAfter && element.scrollHeight - element.clientHeight - element.scrollTop < LOAD_OLDER_PX) {
      void loadNewer();
    }
  }, [scroller, moreBefore, loadOlder, moreAfter, loadNewer]);

  return { list, onScroll, onResize: stayAtFoot, following, unseen, toLatest };
};
