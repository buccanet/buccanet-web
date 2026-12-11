import { useEffect, useState } from 'react';

import { Modal } from '@/components/ui/Modal';
import { common } from '@/i18n/common';
import type { ReactionDetail } from '@/sdk/messageTypes';
import type { ChatMessage } from '@/sdk/types';
import { useSession } from '@/sdk/useBuccanet';

import { reactionDetails } from '../../api/changes';
import { messageStrings } from '../../constants/messageStrings';

interface ReactionsSheetProps {
  message: ChatMessage;
  /** Takes the person's own reaction back. */
  onRemoveMine: () => void;
  onClose: () => void;
}

const chipClass = (on: boolean): string => [
  'inline-flex h-8 shrink-0 items-center gap-1 rounded-full border px-3 text-label tabular-nums transition',
  on ? 'border-accent-fg bg-accent/15 text-fg' : 'border-line text-muted hover:text-fg',
].join(' ');

/** Who reacted, read again whenever the message's reactions change. */
const useDetails = (message: ChatMessage): ReactionDetail[] | null => {
  const session = useSession();
  const [details, setDetails] = useState<ReactionDetail[] | null>(null);
  useEffect(() => {
    let current = true;
    void reactionDetails(session, message.roomId, message.id).then((read) => current && setDetails(read));
    return () => {
      current = false;
    };
  }, [session, message.roomId, message.id, message.reactions]);
  return details;
};

interface ChipsProps {
  message: ChatMessage;
  filter: string | null;
  onFilter: (emoji: string | null) => void;
}

/** All, then one chip per emoji with its count. */
const FilterChips = ({ message, filter, onFilter }: ChipsProps) => {
  const reactions = message.reactions ?? [];
  const total = reactions.reduce((sum, reaction) => sum + reaction.count, 0);
  return (
    <div role="tablist" className="scroll-thin flex gap-2 overflow-x-auto pb-1">
      <button
        type="button" role="tab" aria-selected={filter === null} className={chipClass(filter === null)}
        onClick={() => onFilter(null)}
      >
        {messageStrings.allReactions(total)}
      </button>
      {reactions.map((reaction) => (
        <button
          key={reaction.emoji} type="button" role="tab" aria-selected={filter === reaction.emoji}
          className={chipClass(filter === reaction.emoji)} onClick={() => onFilter(reaction.emoji)}
        >
          <span aria-hidden>{reaction.emoji}</span>
          {reaction.count}
        </button>
      ))}
    </div>
  );
};

const ROW = 'flex min-h-11 w-full items-center gap-3 rounded-small px-2 text-start enabled:hover:bg-raised';

/** One member's reaction; the person's own takes it back on a tap. */
const ReactorRow = ({ detail, onRemove }: { detail: ReactionDetail; onRemove: () => void }) => (
  <li>
    <button type="button" disabled={!detail.own} onClick={onRemove} className={ROW}>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-body">{detail.own ? common.you : detail.name}</span>
        {detail.own ? <span className="block text-caption text-muted">{messageStrings.removeMine}</span> : null}
      </span>
      <span aria-hidden className="text-title">{detail.emoji}</span>
    </button>
  </li>
);

/** Who reacted to a message, with a filter per emoji; the person's own reaction offers to take it back. */
export const ReactionsSheet = ({ message, onRemoveMine, onClose }: ReactionsSheetProps) => {
  const details = useDetails(message);
  const [filter, setFilter] = useState<string | null>(null);
  const shown = (details ?? []).filter((detail) => filter === null || detail.emoji === filter);
  const remove = () => {
    onRemoveMine();
    onClose();
  };
  return (
    <Modal title={messageStrings.reactionsTitle} onClose={onClose}>
      <FilterChips message={message} filter={filter} onFilter={setFilter} />
      <ul className="space-y-1">
        {shown.map((detail) => <ReactorRow key={detail.deviceId} detail={detail} onRemove={remove} />)}
      </ul>
    </Modal>
  );
};
