import type { ReactNode } from 'react';

import { common } from '@/i18n/common';
import type { Quote } from '@/sdk/types';

import { messageStrings } from '../../constants/messageStrings';

interface QuoteCardProps {
  quote: Quote;
  /** Jumps to the quoted message; absent when it cannot be reached. */
  onOpen?: () => void;
  /** Drawn at the end of the card, such as the button that takes the quote off the composer. */
  trailing?: ReactNode;
}

const CARD = 'flex min-w-0 items-stretch gap-2 rounded-small border-s-4 border-accent-fg bg-canvas/60 py-1 pe-2 ps-2 '
  + 'text-start';

/** Who wrote the quoted message: "You" for the person's own. */
export const authorOf = (quote: Quote): string => (quote.own ? common.you : quote.authorName);

/** Who wrote the quoted message, and for a private reply the room it was posted in: `Ada · Announcements`. */
export const sourceOf = (quote: Quote): string => {
  const title = quote.origin?.roomTitle;
  return title ? `${authorOf(quote)} · ${title}` : authorOf(quote);
};

/** What a quote says of its message: its excerpt, or why it shows none. */
const excerptOf = (quote: Quote): string => {
  if (quote.deleted) {
    return messageStrings.deletedQuote;
  }
  return quote.excerpt || (quote.available ? '' : messageStrings.unavailableQuote);
};

/**
 * The message a reply answers: its author and the start of its text on one line. A tap jumps to it when the device
 * holds it; a deleted one says so.
 */
export const QuoteCard = ({ quote, onOpen, trailing }: QuoteCardProps) => {
  const body = (
    <span className="min-w-0 flex-1">
      <span className="block truncate text-caption font-semibold text-accent-fg">{sourceOf(quote)}</span>
      <span className={`block truncate text-label text-muted ${quote.deleted ? 'italic' : ''}`}>
        {excerptOf(quote)}
      </span>
    </span>
  );
  const canOpen = Boolean(onOpen) && quote.available && !quote.deleted;
  return (
    <div className={`${CARD} mb-1`}>
      {canOpen ? (
        <button
          type="button" className="flex min-w-0 flex-1 text-start hover:opacity-80"
          onClick={(event) => {
            event.stopPropagation();
            onOpen?.();
          }}
        >
          {body}
        </button>
      ) : body}
      {trailing}
    </div>
  );
};
