import { useState } from 'react';
import { Check } from 'lucide-react';

import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Icon } from '@/components/ui/Icon';
import { Modal } from '@/components/ui/Modal';
import { formatFromNow } from '@/i18n/dates';
import type { PollOption, PollView } from '@/sdk/roomTypes';
import type { ChatMessage } from '@/sdk/types';
import { useSession } from '@/sdk/useBuccanet';

import { closePoll, vote } from '../api/gatherings';
import { gatheringStrings as t } from '../constants/gatheringStrings';
import { useDeadline } from '../hooks/useDeadline';

interface PollBubbleProps {
  message: ChatMessage;
  poll: PollView;
  /** Takes the message as the person's answer changed it, at once. */
  onChanged: (message: ChatMessage) => void;
}

/** The choices after a tap on one option: it alone, or none when it was the only one, or toggled among several. */
export const nextChoices = (poll: PollView, index: number): number[] => {
  const mine = poll.options.flatMap((option, position) => (option.mine ? [position] : []));
  if (!poll.multiple) {
    return mine.length === 1 && mine[0] === index ? [] : [index];
  }
  return mine.includes(index) ? mine.filter((position) => position !== index) : [...mine, index].sort((a, b) => a - b);
};

const OPTION = 'relative block w-full overflow-hidden rounded-small border border-line px-3 py-2 text-start '
  + 'transition enabled:hover:border-muted disabled:cursor-default';

interface VotesSheetProps {
  poll: PollView;
  onClose: () => void;
}

/** Who chose each option. */
const VotesSheet = ({ poll, onClose }: VotesSheetProps) => (
  <Modal title={t.votesTitle} onClose={onClose}>
    {poll.options.map((option) => (
      <section key={option.text} className="space-y-1">
        <h3 className="flex justify-between text-label font-semibold">
          <span>{option.text}</span><span className="text-muted">{t.votes(option.votes)}</span>
        </h3>
        <p className="text-label text-muted">{option.voters.length > 0 ? option.voters.join(', ') : t.noVoter}</p>
      </section>
    ))}
  </Modal>
);

interface PollChoiceProps {
  option: PollOption;
  multiple: boolean;
  closed: boolean;
  /** The highest count among the options, which fills a whole bar. */
  most: number;
  onChoose: () => void;
}

/** One option: its bar sized by its share of the highest count, its text, its count and the person's mark. */
const PollChoice = ({ option, multiple, closed, most, onChoose }: PollChoiceProps) => (
  <button
    type="button" disabled={closed} onClick={onChoose}
    role={multiple ? 'checkbox' : 'radio'} aria-checked={option.mine} className={OPTION}
  >
    <span
      aria-hidden className="absolute inset-y-0 start-0 bg-accent/20 transition-[width] duration-300"
      style={{ width: `${(option.votes / most) * 100}%` }}
    />
    <span className="relative flex items-center gap-2 text-label">
      {option.mine ? <Icon icon={Check} size="1rem" className="text-accent-fg" /> : null}
      <span className="min-w-0 flex-1">{option.text}</span>
      <span key={option.votes} className="count-in tabular-nums text-muted">{option.votes}</span>
    </span>
  </button>
);

/** Who answered, and for its author the button that closes the poll after a confirmation. */
const PollActions = ({ message, poll, onChanged }: PollBubbleProps) => {
  const session = useSession();
  const [sheet, setSheet] = useState<'votes' | 'close' | null>(null);
  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <Button size="tiny" variant="ghost" onClick={() => setSheet('votes')}>{t.voters(poll.voters)}</Button>
        {message.own && !poll.closed ? (
          <Button size="tiny" variant="outline" onClick={() => setSheet('close')}>{t.close}</Button>
        ) : null}
      </div>
      {sheet === 'votes' ? <VotesSheet poll={poll} onClose={() => setSheet(null)} /> : null}
      {sheet === 'close' ? (
        <ConfirmDialog
          title={t.closeTitle} confirmLabel={t.close} onClose={() => setSheet(null)}
          onConfirm={() => closePoll(session, message.roomId, message.id).then(onChanged)}
        >
          <p>{t.closeBody}</p>
        </ConfirmDialog>
      ) : null}
    </>
  );
};

/** What the poll asks of the person now: closed, or how to answer and when answers stop. */
const pollState = (poll: PollView, now: number): string => {
  if (poll.closed) {
    return t.closed;
  }
  const how = poll.multiple ? t.pickMany : t.pickOne;
  return poll.closesAtMs ? `${how} · ${t.closesIn(formatFromNow(poll.closesAtMs, now))}` : how;
};

/**
 * A poll: each option with a bar and a count that move to the new values, the person's choices marked, who voted
 * in a sheet, when it closes and its closed state, which comes at its deadline. Its author can close it.
 */
export const PollBubble = ({ message, poll: given, onChanged }: PollBubbleProps) => {
  const session = useSession();
  const { poll, now } = useDeadline(given);
  const most = Math.max(1, ...poll.options.map((option) => option.votes));
  const choose = (index: number) =>
    void vote(session, message.roomId, message.id, nextChoices(poll, index)).then(onChanged);
  return (
    <div className="w-72 max-w-full space-y-2">
      <p className="text-body font-semibold">{poll.question}</p>
      <p className="text-caption text-muted">{pollState(poll, now)}</p>
      <div role={poll.multiple ? 'group' : 'radiogroup'} aria-label={poll.question} className="space-y-1">
        {poll.options.map((option, index) => (
          <PollChoice
            key={option.text}
            option={option}
            multiple={poll.multiple}
            closed={poll.closed}
            most={most}
            onChoose={() => choose(index)}
          />
        ))}
      </div>
      <PollActions message={message} poll={poll} onChanged={onChanged} />
    </div>
  );
};
