/** A text cut into the parts a search matched and the rest, by the UTF-16 ranges the SDK gives. Pure. */

import type { TextRange } from '@/sdk/messageTypes';

export interface Segment {
  text: string;
  hit: boolean;
}

/** Characters shown before the first match when a text is cut down to it. */
const LEAD = 24;

export const segments = (text: string, ranges: readonly TextRange[]): Segment[] => {
  const parts: Segment[] = [];
  let at = 0;
  for (const range of [...ranges].sort((a, b) => a.start - b.start)) {
    if (range.start > at) {
      parts.push({ text: text.slice(at, range.start), hit: false });
    }
    parts.push({ text: text.slice(Math.max(at, range.start), range.end), hit: true });
    at = Math.max(at, range.end);
  }
  if (at < text.length) {
    parts.push({ text: text.slice(at), hit: false });
  }
  return parts.filter((part) => part.text !== '');
};

/** The text from a little before its first match, with the ranges moved to match, so a long text shows its hit. */
export const aroundFirstHit = (text: string, ranges: readonly TextRange[]): { text: string; ranges: TextRange[] } => {
  const first = Math.min(...ranges.map((range) => range.start));
  if (!Number.isFinite(first) || first <= LEAD) {
    return { text, ranges: [...ranges] };
  }
  const cut = first - LEAD;
  const lead = '…';
  return {
    text: lead + text.slice(cut),
    ranges: ranges.map((range) => ({ start: range.start - cut + lead.length, end: range.end - cut + lead.length })),
  };
};
