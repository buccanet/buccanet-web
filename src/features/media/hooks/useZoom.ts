import { useRef, useState, type PointerEvent, type WheelEvent } from 'react';

/** How far the picture zooms in and out. */
const MIN = 1;
const MAX = 5;
const DOUBLE_TAP_MS = 300;
/** A swipe this long moves to the next item or closes the viewer. */
const SWIPE_PX = 80;

export interface View {
  scale: number;
  x: number;
  y: number;
}

const REST: View = { scale: 1, x: 0, y: 0 };

const clamp = (scale: number): number => Math.min(MAX, Math.max(MIN, scale));

/** A view at another scale; back at rest once it is no larger than the screen. */
const scaledTo = (view: View, scale: number): View => (clamp(scale) === 1 ? REST : { ...view, scale: clamp(scale) });

interface ZoomHandlers {
  onSwipe: (direction: 'previous' | 'next' | 'close') => void;
}

const swipeOf = (dx: number, dy: number): 'previous' | 'next' | 'close' | null => {
  if (dy > SWIPE_PX && dy > Math.abs(dx)) {
    return 'close';
  }
  if (Math.abs(dx) > SWIPE_PX) {
    return dx < 0 ? 'next' : 'previous';
  }
  return null;
};

interface Point {
  x: number;
  y: number;
}

/** Where a gesture began: its point, the view then and the spread of a pinch. */
interface Gesture extends Point {
  view: View;
  distance: number;
}

/** The distance between the first two pointers, or 0 while fewer are down. */
const spreadOf = (pointers: Map<number, Point>): number => {
  const [a, b] = [...pointers.values()];
  return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
};

/** The view a moving pointer leads to: a pinch scales it, a drag moves a zoomed picture, else it stays. */
const viewAfterMove = (from: Gesture, pointers: Map<number, Point>, event: PointerEvent): View | null => {
  if (pointers.size === 2 && from.distance > 0) {
    return scaledTo(from.view, (from.view.scale * spreadOf(pointers)) / from.distance);
  }
  if (from.view.scale > 1) {
    return { ...from.view, x: from.view.x + event.clientX - from.x, y: from.view.y + event.clientY - from.y };
  }
  return null;
};

/** Calls onDouble when a tap follows the one before it closely enough. */
const useDoubleTap = (onDouble: () => void) => {
  const lastTap = useRef(0);
  return (timeStamp: number) => {
    if (timeStamp - lastTap.current < DOUBLE_TAP_MS) {
      onDouble();
      lastTap.current = 0;
    } else {
      lastTap.current = timeStamp;
    }
  };
};

interface PointerGestureOptions extends ZoomHandlers {
  view: View;
  setView: (view: View) => void;
}

/** The pointer handlers of the picture: double tap, pinch, drag and swipe. */
const usePointerGestures = ({ view, setView, onSwipe }: PointerGestureOptions) => {
  const pointers = useRef(new Map<number, Point>());
  const start = useRef<Gesture | null>(null);
  const tap = useDoubleTap(() => setView(view.scale > 1 ? REST : { scale: 2.5, x: 0, y: 0 }));
  const onPointerDown = (event: PointerEvent) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    start.current = { x: event.clientX, y: event.clientY, view, distance: spreadOf(pointers.current) };
    tap(event.timeStamp);
  };
  const onPointerMove = (event: PointerEvent) => {
    const from = start.current;
    if (!from || !pointers.current.has(event.pointerId)) {
      return;
    }
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    const next = viewAfterMove(from, pointers.current, event);
    if (next) {
      setView(next);
    }
  };
  const onPointerUp = (event: PointerEvent) => {
    const from = start.current;
    pointers.current.delete(event.pointerId);
    if (from && from.view.scale === 1 && pointers.current.size === 0) {
      const swipe = swipeOf(event.clientX - from.x, event.clientY - from.y);
      if (swipe) {
        onSwipe(swipe);
      }
    }
    start.current = pointers.current.size > 0 ? start.current : null;
  };
  return { onPointerDown, onPointerMove, onPointerUp, onPointerCancel: onPointerUp };
};

/**
 * The gestures of the viewer's picture: the wheel and a pinch zoom continuously, a double tap zooms in or back,
 * a drag moves a zoomed picture, and at rest a swipe sideways changes item and a swipe down closes.
 */
export const useZoom = ({ onSwipe }: ZoomHandlers) => {
  const [view, setView] = useState<View>(REST);
  const pointer = usePointerGestures({ view, setView, onSwipe });
  const onWheel = (event: WheelEvent) => setView(scaledTo(view, view.scale * Math.exp(-event.deltaY / 400)));
  const zoomBy = (factor: number) => setView((held) => scaledTo(held, held.scale * factor));
  return {
    view, reset: () => setView(REST), zoomBy,
    handlers: { ...pointer, onWheel },
  };
};
