import { useRef, useState, type MouseEvent, type PointerEvent, type RefObject } from 'react';

/** How long a finger rests on a bubble before its actions open. */
const LONG_PRESS_MS = 450;
/** A finger that moves further than this scrolls or swipes, and opens nothing. */
const MOVE_SLOP_PX = 10;
/** Two taps closer than this in time react. */
const DOUBLE_TAP_MS = 300;
/** A swipe to the right this long prepares a reply; past it the bubble resists. */
const REPLY_AT_PX = 56;
const SWIPE_MAX_PX = 80;
/** The direction of a gesture is decided once it moved this far. */
const DECIDE_PX = 8;

interface GestureHandlers {
  /** Opens the message's actions beside the bubble. */
  onMenu: () => void;
  onDoubleTap: () => void;
  onSwipeReply: () => void;
  /** False while the person picks messages, when a press toggles the message instead. */
  enabled: boolean;
}

interface Press {
  x: number;
  y: number;
  timer: number;
  axis: 'none' | 'x' | 'y';
  menuOpened: boolean;
}

/** A finger's swipe, followed with resistance past the reply point. */
const swipeOffset = (dx: number): number => {
  if (dx <= 0) {
    return 0;
  }
  return dx <= REPLY_AT_PX ? dx : Math.min(SWIPE_MAX_PX, REPLY_AT_PX + (dx - REPLY_AT_PX) / 3);
};

const isTouch = (event: PointerEvent): boolean => event.pointerType === 'touch' || event.pointerType === 'pen';

/** Whether the person selected text inside the element, which a right click then copies the browser's way. */
const selectsTextIn = (element: Element): boolean => {
  const selection = window.getSelection();
  return Boolean(selection && !selection.isCollapsed && selection.anchorNode && element.contains(selection.anchorNode));
};

/**
 * The swipe offset shown, the one the latest move set, which a release reads before the view caught up, and
 * whether a finger drags the bubble now, which follows it without easing.
 */
const useOffset = () => {
  const [offset, setShown] = useState(0);
  const [dragging, setDragging] = useState(false);
  const moved = useRef(0);
  const setOffset = (next: number, held: boolean) => {
    moved.current = next;
    setShown(next);
    setDragging(held);
  };
  return { offset, dragging, moved, setOffset };
};

/** How long after a double tap the browser's own click of that tap may still come. */
const GHOST_CLICK_MS = 500;

/**
 * Swallows the click the browser makes of the tap that just reacted: the reaction's pill shows under the finger as
 * the list moves, and that click would open who reacted.
 */
const swallowNextClick = (): void => {
  const until = performance.now() + GHOST_CLICK_MS;
  const swallow = (event: Event) => {
    window.removeEventListener('click', swallow, true);
    if (performance.now() < until) {
      event.preventDefault();
      event.stopPropagation();
    }
  };
  window.addEventListener('click', swallow, true);
  window.setTimeout(() => window.removeEventListener('click', swallow, true), GHOST_CLICK_MS);
};

/** A tap, or the second of two quick taps, which reacts. */
const useDoubleTap = (onDoubleTap: () => void) => {
  const lastTap = useRef(0);
  return (at: number) => {
    if (at - lastTap.current < DOUBLE_TAP_MS) {
      lastTap.current = 0;
      swallowNextClick();
      onDoubleTap();
    } else {
      lastTap.current = at;
    }
  };
};

/** Decides the direction of a finger's move once, and follows a swipe to the right with its offset. */
const followMove = (held: Press, event: PointerEvent, swipe: ReturnType<typeof useOffset>) => {
  const dx = event.clientX - held.x;
  const dy = event.clientY - held.y;
  if (held.axis === 'none' && Math.hypot(dx, dy) > Math.max(DECIDE_PX, MOVE_SLOP_PX - 2)) {
    held.axis = Math.abs(dx) > Math.abs(dy) * 1.5 && dx > 0 ? 'x' : 'y';
    window.clearTimeout(held.timer);
  }
  if (held.axis === 'x') {
    const next = swipeOffset(dx);
    if (next >= REPLY_AT_PX && swipe.moved.current < REPLY_AT_PX) {
      navigator.vibrate?.(10);
    }
    swipe.setOffset(next, true);
  }
};

/** A finger down on a bubble, which opens its actions if it rests there without moving. */
const startPress = (event: PointerEvent, onMenu: () => void): Press => {
  const held: Press = { x: event.clientX, y: event.clientY, timer: 0, axis: 'none', menuOpened: false };
  held.timer = window.setTimeout(() => {
    if (held.axis === 'none') {
      held.menuOpened = true;
      navigator.vibrate?.(10);
      onMenu();
    }
  }, LONG_PRESS_MS);
  return held;
};

/**
 * A right click opens the bubble's actions, unless the person selected text in it or clicked a link, which keep the
 * browser's menu; a long press that opened them already is not doubled.
 */
const contextMenuOf = (enabled: boolean, press: RefObject<Press | null>, onMenu: () => void) => {
  const onContextMenu = (event: MouseEvent<HTMLElement>) => {
    if (!enabled || selectsTextIn(event.currentTarget) || (event.target as Element).closest('a')) {
      return;
    }
    event.preventDefault();
    if (!press.current?.menuOpened) {
      onMenu();
    }
  };
  return onContextMenu;
};

/**
 * The gestures of a bubble: a right click or a long press opens its actions, a double tap reacts, and a swipe to the
 * right prepares a reply. A mostly vertical move stays a scroll, and a swipe brought back before the reply point
 * does nothing. However the touch ends, lifted, cancelled or taken by the system, the bubble springs back.
 */
export const useBubbleGestures = ({ onMenu, onDoubleTap, onSwipeReply, enabled }: GestureHandlers) => {
  const press = useRef<Press | null>(null);
  const swipe = useOffset();
  const tap = useDoubleTap(onDoubleTap);
  /** Lets go of the bubble, which springs back to its place from wherever it stands. */
  const end = () => {
    window.clearTimeout(press.current?.timer);
    press.current = null;
    swipe.setOffset(0, false);
  };
  const onPointerDown = (event: PointerEvent<HTMLElement>) => {
    if (!enabled || !isTouch(event)) {
      return;
    }
    // The bubble keeps the finger's events while it drags, so the lift lands here even off the bubble.
    event.currentTarget.setPointerCapture(event.pointerId);
    press.current = startPress(event, onMenu);
  };
  const onPointerMove = (event: PointerEvent) => press.current && followMove(press.current, event, swipe);
  const onPointerUp = (event: PointerEvent) => {
    const held = press.current;
    if (held?.axis === 'x' && swipe.moved.current >= REPLY_AT_PX) {
      onSwipeReply();
    } else if (held?.axis === 'none' && !held.menuOpened) {
      tap(event.timeStamp);
    }
    end();
  };
  const onContextMenu = contextMenuOf(enabled, press, onMenu);
  return {
    offset: swipe.offset,
    dragging: swipe.dragging,
    armed: swipe.offset >= REPLY_AT_PX,
    handlers: {
      onPointerDown, onPointerMove, onPointerUp, onPointerCancel: end, onLostPointerCapture: end, onContextMenu,
    },
  };
};
