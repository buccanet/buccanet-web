import type { TextRange } from '@/sdk/messageTypes';

import { segments } from '../utils/highlight';

/** A text with what the search matched marked in the accent. */
export const Highlighted = ({ text, ranges }: { text: string; ranges: readonly TextRange[] }) => (
  <>
    {segments(text, ranges).map((part, index) => (part.hit
      // The parts of one text never move, so their place names them.
      ? <mark key={index} className="rounded-small bg-accent/30 px-px text-fg">{part.text}</mark>
      : <span key={index}>{part.text}</span>))}
  </>
);
