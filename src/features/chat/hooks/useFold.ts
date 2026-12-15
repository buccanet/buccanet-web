import { useLayoutEffect, useRef, useState } from 'react';

/** A text shorter than this, on fewer lines, never reaches the fold: the bubble skips measuring it. */
const MAY_FOLD_CHARS = 900;
const MAY_FOLD_LINES = 30;

/**
 * The most of a folded text the bubble lays out: more than 30 lines hold on the widest bubble, so the fold looks the
 * same, while the browser never lays out a 16,000 character text before the person asks for it.
 */
const FOLDED_CHARS = 4000;

/** The messages the person unfolded, kept while the page lives, so a bubble scrolled away and back stays open. */
const unfolded = new Set<string>();

const mayFold = (text: string): boolean =>
  text.length > MAY_FOLD_CHARS || text.split('\n').length > MAY_FOLD_LINES;

/**
 * Folds a long text after its first lines, as its CSS clamps it, and tells whether the clamp hides anything, which
 * a window or font size change measures again. A folded text lays out only its start. `unfold` opens it in place for
 * good.
 */
export const useFold = (messageId: string, text: string) => {
  const box = useRef<HTMLParagraphElement>(null);
  const [open, setOpen] = useState(() => unfolded.has(messageId));
  const [hiding, setHiding] = useState(false);
  const folds = !open && mayFold(text);
  useLayoutEffect(() => {
    const element = box.current;
    if (!folds || !element) {
      setHiding(false);
      return undefined;
    }
    const measure = () => setHiding(element.scrollHeight > element.clientHeight + 1);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [folds]);
  const unfold = () => {
    unfolded.add(messageId);
    setOpen(true);
  };
  const cut = folds && text.length > FOLDED_CHARS;
  const shown = cut ? [...text].slice(0, FOLDED_CHARS).join('') : text;
  return { box, folds, hiding: folds && (hiding || cut), shown, unfold };
};
