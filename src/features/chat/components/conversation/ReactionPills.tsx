import { useLayoutEffect, useRef } from 'react';

import type { ChatMessage, ReactionCount } from '@/sdk/types';

import { messageStrings } from '../../constants/messageStrings';
import { landReaction } from '../../utils/reactionFlight';

/** The most emoji a message shows; the details sheet lists every one. */
const SHOWN = 4;

interface ReactionPillsProps {
  message: ChatMessage;
  onOpen: () => void;
}

const PILL = 'tap-zone pop-in inline-flex h-7 items-center gap-1 rounded-full border px-2 text-label tabular-nums '
  + 'transition hover:brightness-95 active:scale-95';

const pillClass = (reaction: ReactionCount): string =>
  `${PILL} ${reaction.mine ? 'border-accent-fg bg-accent/15 text-fg' : 'border-line bg-surface text-muted'}`;

interface PillProps {
  messageId: string;
  reaction: ReactionCount;
  onOpen: () => void;
}

/** One emoji's pill; when it turns into the person's own reaction, it flies in from where the emoji was picked. */
const Pill = ({ messageId, reaction, onOpen }: PillProps) => {
  const pill = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => {
    if (reaction.mine && pill.current) {
      landReaction(pill.current, messageId, reaction.emoji);
    }
  }, [reaction.mine, messageId, reaction.emoji]);
  return (
    <button
      ref={pill} type="button" className={pillClass(reaction)} onClick={onOpen}
      aria-label={messageStrings.reactionCount(reaction.emoji, reaction.count, reaction.mine)}
    >
      <span aria-hidden>{reaction.emoji}</span>
      {reaction.count > 1 ? <span key={reaction.count} className="count-in text-caption">{reaction.count}</span> : null}
    </button>
  );
};

/**
 * The reactions under a bubble, one pill per emoji in the order each first appeared, the person's own highlighted.
 * A tap opens who reacted. Past a few emoji the last pill counts the rest.
 */
export const ReactionPills = ({ message, onOpen }: ReactionPillsProps) => {
  const reactions = message.reactions ?? [];
  if (reactions.length === 0) {
    return null;
  }
  const shown = reactions.slice(0, SHOWN);
  const rest = reactions.slice(SHOWN).reduce((sum, reaction) => sum + reaction.count, 0);
  return (
    <div className={`-mt-1 flex flex-wrap gap-1 ${message.own ? 'justify-end' : 'ps-10'}`}>
      {shown.map((reaction) => (
        <Pill key={reaction.emoji} messageId={message.id} reaction={reaction} onOpen={onOpen} />
      ))}
      {rest > 0 ? (
        <button type="button" className={pillClass({ emoji: '', count: rest, mine: false })} onClick={onOpen}>
          <span className="text-caption">+{rest}</span>
        </button>
      ) : null}
    </div>
  );
};
