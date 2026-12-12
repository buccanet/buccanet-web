/** An author's color in a group, derived from its id, so it stays the same as members come and go. Pure. */

const COLORS = [
  'text-author-1', 'text-author-2', 'text-author-3', 'text-author-4',
  'text-author-5', 'text-author-6', 'text-author-7', 'text-author-8',
] as const;

/** A stable small hash of an id, FNV-1a on its UTF-16 units. */
const hashOf = (id: string): number => {
  let hash = 0x811c9dc5;
  for (let index = 0; index < id.length; index += 1) {
    hash = Math.imul(hash ^ id.charCodeAt(index), 0x01000193) >>> 0;
  }
  return hash;
};

export const authorColor = (id: string): string => COLORS[hashOf(id) % COLORS.length] ?? COLORS[0];
