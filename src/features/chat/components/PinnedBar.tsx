import { useState } from 'react';
import { Pin } from 'lucide-react';

import { Icon } from '@/components/ui/Icon';
import type { Quote } from '@/sdk/types';

import { messageStrings } from '../constants/messageStrings';
import { authorOf } from './conversation/QuoteCard';

interface PinnedBarProps {
  pinned: Quote[];
  /** Shows a pinned message in the conversation. */
  onJump: (messageId: string) => void;
}

const BAR = 'flex min-h-12 w-full items-center gap-3 border-b border-line bg-surface px-4 py-1 text-start transition '
  + 'hover:bg-raised active:bg-line';

/**
 * The room's pinned messages under its header, one at a time. A tap shows that message and moves the bar to the
 * next pin, round the list, newest first.
 */
export const PinnedBar = ({ pinned, onJump }: PinnedBarProps) => {
  const [index, setIndex] = useState(0);
  const pins = [...pinned].reverse();
  const count = pins.length;
  const shown = pins[index % Math.max(1, count)];
  if (!shown) {
    return null;
  }
  const at = index % count;
  return (
    <button
      type="button" className={BAR}
      aria-label={messageStrings.pinnedOf(at + 1, count)}
      onClick={() => {
        onJump(shown.id);
        setIndex(at + 1);
      }}
    >
      {count > 1 ? (
        <span aria-hidden className="flex h-8 w-1 flex-col gap-1">
          {pins.slice(0, 4).map((pin, position) => (
            <span key={pin.id} className={`flex-1 rounded-full ${position === at % 4 ? 'bg-accent-fg' : 'bg-line'}`} />
          ))}
        </span>
      ) : null}
      <Icon icon={Pin} className="text-accent-fg" />
      <span className="min-w-0 flex-1">
        <span className="block text-caption font-semibold text-accent-fg">
          {count > 1 ? messageStrings.pinnedOf(at + 1, count) : messageStrings.pinnedBar}
        </span>
        <span className="block truncate text-label text-muted">
          {shown.deleted ? messageStrings.deletedQuote : `${authorOf(shown)}: ${shown.excerpt}`}
        </span>
      </span>
    </button>
  );
};
