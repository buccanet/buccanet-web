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
 * Where the conversation stands: it opens at the first unread message or at the latest one, follows new messages
 * while the reader is at the foot, leaves the reader in place while they read older ones and counts what arrives,
 * and reads the page before as the reader nears the top.
 */
export const useConversationScroll = ({ scroller, rows, ready, moreBefore, loadOlder }: ScrollOptions) => {
  const list = useRef<VirtualizerHandle>(null);
  const placed = useRef(false);
  const atBottom = useRef(true);
  const lastKey = useRef<string | undefined>(undefined);
  const [following, setFollowing] = useState(true);
  const [unseen, setUnseen] = useState(0);  const toLatest = useToLatest(scroller, useCallback(() => setUnseen(0), []));

  useLayoutEffect(() => {
    if (!ready || rows.length === 0) {
      return;
    }
    const arrived = arrivedAfter(rows, lastKey.current);
    lastKey.current = lastMessageKey(rows);
    if (!placed.current) {
      placed.current = true;
      placeAtOpen(rows, list.current, toLatest);
    } else if (arrived.length > 0 && (atBottom.current || ownJustWritten(arrived))) {
      toLatest();
    } else if (arrived.length > 0) {
      setUnseen((count) => count + arrived.filter((row) => row.kind === 'message' && !row.message.own).length);
    }
  }, [rows, ready, toLatest]);

  useFillView({ scroller, rows, placed, moreBefore, loadOlder });

  const onScroll = useCallback((offset: number) => {
    const element = scroller.current;
    if (!element) {
      return;
    }
    atBottom.current = nearFoot(element);
    setFollowing(atBottom.current);
    if (atBottom.current) {
      setUnseen(0);
    }
    if (placed.current && moreBefore && offset < LOAD_OLDER_PX) {
      void loadOlder();
    }
  }, [scroller, moreBefore, loadOlder]);

  const onResize = useStayAtFoot(scroller, atBottom);

  return { list, onScroll, onResize, following, unseen, toLatest };
};
