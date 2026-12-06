import { useCallback, useEffect, useRef, useState, type CSSProperties, type RefObject } from 'react';
import { createPortal } from 'react-dom';

export interface MenuItem {
  label: string;
  onSelect: () => void;
}

interface MenuProps {
  /** What the trigger button reads as, such as `Message actions`. */
  label: string;
  items: MenuItem[];
  /** Classes of the trigger button, such as showing it on hover only. */
  className?: string;
}

const WIDTH = 192;
const GAP = 4;

/** Below the trigger, or above it near the foot of the window, and kept inside the window's width. */
const placeAt = (trigger: DOMRect): CSSProperties => {
  const left = Math.min(Math.max(8, trigger.left), window.innerWidth - WIDTH - 8);
  if (trigger.bottom + 120 < window.innerHeight) {
    return { left, top: trigger.bottom + GAP, width: WIDTH };
  }
  return { left, bottom: window.innerHeight - trigger.top + GAP, width: WIDTH };
};

/** Closes the open menu on Escape, on a press outside it, and when the page scrolls under it. */
const useDismiss = (open: boolean, inside: (target: Node) => boolean, close: () => void) => {
  useEffect(() => {
    if (!open) {
      return undefined;
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        close();
      }
    };
    const onPress = (event: PointerEvent) => {
      if (!inside(event.target as Node)) {
        close();
      }
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('pointerdown', onPress);
    window.addEventListener('scroll', close, true);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('pointerdown', onPress);
      window.removeEventListener('scroll', close, true);
    };
  }, [open, inside, close]);
};

const TRIGGER = 'grid size-7 place-items-center rounded-lg text-chalk-2 transition hover:bg-ink-3 hover:text-chalk';
const LIST = 'fixed z-[60] rounded-xl border border-line bg-ink-2 p-1 shadow-2xl';
const ITEM = 'flex h-9 w-full items-center rounded-lg px-3 text-left text-sm text-chalk hover:bg-ink-3 focus:bg-ink-3 '
  + 'focus:outline-none';

interface MenuListProps {
  label: string;
  items: MenuItem[];
  place: CSSProperties;
  onClose: () => void;
  ref: RefObject<HTMLDivElement | null>;
}

/** The open list, over the page beside its trigger. Picking an item closes it first. */
const MenuList = ({ label, items, place, onClose, ref }: MenuListProps) =>
  createPortal(
    <div ref={ref} role="menu" aria-label={label} style={place} className={LIST}>
      {items.map((item) => (
        <button
          key={item.label} type="button" role="menuitem" className={ITEM}
          onClick={() => {
            onClose();
            item.onSelect();
          }}
        >
          {item.label}
        </button>
      ))}
    </div>,
    document.body,
  );

/** A button that opens a short list of actions, drawn by the app over the page. */
export const Menu = ({ label, items, className = '' }: MenuProps) => {
  const [place, setPlace] = useState<CSSProperties | null>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setPlace(null), []);
  const inside = useCallback(
    (target: Node) => Boolean(list.current?.contains(target) || trigger.current?.contains(target)),
    [],
  );
  useDismiss(place !== null, inside, close);
  useEffect(() => {
    list.current?.querySelector<HTMLButtonElement>('[role="menuitem"]')?.focus();
  }, [place]);
  const toggle = () => setPlace(place || !trigger.current ? null : placeAt(trigger.current.getBoundingClientRect()));
  return (
    <>
      <button
        ref={trigger} type="button" aria-label={label} aria-haspopup="menu" aria-expanded={place !== null}
        className={`${TRIGGER} ${place ? 'bg-ink-3 text-chalk' : className}`} onClick={toggle}
      >
        <span aria-hidden className="text-base leading-none">⋯</span>
      </button>
      {place ? <MenuList ref={list} label={label} items={items} place={place} onClose={close} /> : null}
    </>
  );
};
