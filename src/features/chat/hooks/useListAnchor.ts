import { useCallback, useLayoutEffect, useRef } from 'react';

/** Where a list stood: the row at its top, by a stable id, and how far that row sat from the top. */
interface Anchor {
  id: string;
  offset: number;
}

/** The anchors of the page's lists, by the attribute that names their rows; they outlive the list's mount. */
const anchors = new Map<string, Anchor>();

/** The first row whose bottom is still in view. */
const topRow = (list: HTMLElement, attribute: string): HTMLElement | undefined =>
  [...list.querySelectorAll<HTMLElement>(`[${attribute}]`)].find((row) => row.offsetTop + row.offsetHeight > list.scrollTop);

/**
 * Keeps a scrolled list at the same rows when it comes back into sight or mounts again, by the id of the row at its
 * top and that row's offset, which stays true when rows above it come or go.
 */
export const useListAnchor = <T extends HTMLElement>(hidden: boolean, attribute: string) => {
  const ref = useRef<T>(null);
  const onScroll = useCallback(() => {
    const list = ref.current;
    const row = list ? topRow(list, attribute) : undefined;
    const id = row?.getAttribute(attribute);
    if (list && row && id) {
      anchors.set(attribute, { id, offset: row.offsetTop - list.scrollTop });
    }
  }, [attribute]);
  useLayoutEffect(() => {
    const list = ref.current;
    const anchor = anchors.get(attribute);
    if (hidden || !list || !anchor) {
      return;
    }
    const row = list.querySelector<HTMLElement>(`[${attribute}="${CSS.escape(anchor.id)}"]`);
    if (row) {
      list.scrollTop = row.offsetTop - anchor.offset;
    }
  }, [hidden, attribute]);
  return { ref, onScroll };
};
