import {
  useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject,
} from 'react';
import { createPortal } from 'react-dom';

import { useLeave } from './useLeave';

interface PopoverProps {
  /** Where the thing it belongs to stands on screen, such as a message bubble. */
  anchor: DOMRect;
  /** What the surface reads as. */
  label: string;
  onClose: () => void;
  children: ReactNode;
  /** `dialog` for a surface with mixed controls, `menu` for a plain list of actions. */
  role?: 'dialog' | 'menu';
}

const SURFACE = 'enter-overlay fixed max-w-[calc(100vw-1rem)] rounded-menu border border-line bg-surface p-1 '
  + 'shadow-overlay';

const MARGIN = 8;
const GAP = 6;

/** Above the anchor when the space below cannot hold the surface, and always inside the window. */
export const placeBeside = (anchor: DOMRect, size: { width: number; height: number }): CSSProperties => {
  const below = window.innerHeight - anchor.bottom - MARGIN;
  const above = anchor.top - MARGIN;
  const fitsBelow = below >= size.height + GAP || below >= above;
  const top = fitsBelow
    ? Math.min(anchor.bottom + GAP, window.innerHeight - size.height - MARGIN)
    : Math.max(MARGIN, anchor.top - size.height - GAP);
  const left = Math.min(Math.max(MARGIN, anchor.left), window.innerWidth - size.width - MARGIN);
  return { top: Math.max(MARGIN, top), left: Math.max(MARGIN, left) };
};

/** Closes on Escape and on a press outside, and gives the focus back to where it was once closed. */
const useDismiss = (surface: RefObject<HTMLDivElement | null>, onClose: () => void) => {
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        close.current();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => {
      window.removeEventListener('keydown', onKey, true);
      before?.focus({ preventScroll: true });
    };
  }, [surface]);
};

/**
 * A surface that floats beside what it belongs to, drawn by the app over the page: placed where it fits, closed by
 * Escape or a press outside, which never reaches what lies behind it. Closing fades it out from where it stands.
 */
export const Popover = ({ anchor, label, onClose, children, role = 'dialog' }: PopoverProps) => {
  const surface = useRef<HTMLDivElement>(null);
  const [place, setPlace] = useState<CSSProperties>({ top: anchor.bottom + GAP, left: anchor.left, opacity: 0 });
  const { leaving, leave } = useLeave(surface, onClose);
  useDismiss(surface, leave);
  useLayoutEffect(() => {
    const element = surface.current;
    if (element) {
      setPlace(placeBeside(anchor, { width: element.offsetWidth, height: element.offsetHeight }));
      element.querySelector<HTMLElement>('button, [href], input, [tabindex="0"]')?.focus({ preventScroll: true });
    }
  }, [anchor]);
  return createPortal(
    <div
      data-leaving={leaving || undefined} className="fixed inset-0 z-[55] data-leaving:pointer-events-none"
      onPointerDown={(event) => {
        if (event.target === event.currentTarget) {
          event.preventDefault();
          leave();
        }
      }}
      onContextMenu={(event) => event.preventDefault()}
    >
      <div
        ref={surface} role={role} aria-label={label} style={place} data-leaving={leaving || undefined}
        className={SURFACE}
      >
        {children}
      </div>
    </div>,
    document.body,
  );
};
