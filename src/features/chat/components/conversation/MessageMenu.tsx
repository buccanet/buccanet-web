import {
  Copy, Flag, Forward, Info, ListChecks, MessageSquareReply, Pencil, Pin, PinOff, Plus, Reply, Star, StarOff, Trash2,
  type LucideIcon,
} from 'lucide-react';

import { Icon } from '@/components/ui/Icon';
import { Popover } from '@/components/ui/Popover';
import type { MessageActions } from '@/sdk/messageTypes';
import type { ChatMessage } from '@/sdk/types';

import { messageStrings } from '../../constants/messageStrings';
import { QUICK_REACTIONS } from '../../hooks/useInteractions';
import type { MenuAction } from '../../hooks/useMessageInteractions';

interface MessageMenuProps {
  message: ChatMessage;
  actions: MessageActions;
  anchor: DOMRect;
  /** The person may report its author. */
  reportable: boolean;
  /** Gets the emoji and where it stood on screen. */
  onReact: (emoji: string, from: DOMRect) => void;
  onAction: (action: MenuAction) => void;
  onClose: () => void;
}

interface Entry {
  action: MenuAction;
  label: string;
  icon: LucideIcon;
  danger?: boolean;
  /** Why the action waits, shown under its name while it cannot run yet. */
  waiting?: string;
}

/** The actions a message allows now, in the order every platform shows them. */
const entriesOf = (message: ChatMessage, actions: MessageActions, reportable: boolean): Entry[] => {
  const entries: (Entry | false)[] = [
    actions.reply && { action: 'reply', label: messageStrings.reply, icon: Reply },
    actions.replyPrivately && {
      action: 'replyPrivately', label: messageStrings.replyPrivately, icon: MessageSquareReply,
    },
    actions.copy && Boolean(message.text) && { action: 'copy', label: messageStrings.copy, icon: Copy },
    (actions.forward || actions.forwardNeedsDownload) && {
      action: 'forward', label: messageStrings.forward, icon: Forward,
      waiting: actions.forwardNeedsDownload ? messageStrings.forwardNeedsDownload : undefined,
    },
    !message.deleted && message.seq > 0 && {
      action: 'star', label: message.starred ? messageStrings.unstar : messageStrings.star,
      icon: message.starred ? StarOff : Star,
    },
    actions.pin && {
      action: 'pin', label: message.pinned ? messageStrings.unpin : messageStrings.pin,
      icon: message.pinned ? PinOff : Pin,
    },
    actions.edit && { action: 'edit', label: messageStrings.edit, icon: Pencil },
    message.own && message.seq > 0 && { action: 'info', label: messageStrings.info, icon: Info },
    { action: 'select', label: messageStrings.select, icon: ListChecks },
    reportable && { action: 'report', label: messageStrings.report, icon: Flag, danger: true },
    { action: 'delete', label: messageStrings.delete, icon: Trash2, danger: true },
  ];
  return entries.filter((entry): entry is Entry => entry !== false);
};

const REACT_BAR = 'flex items-center gap-1 border-b border-line pb-1';
const EMOJI = 'tap-zone grid size-10 place-items-center rounded-full text-title transition hover:bg-raised '
  + 'active:scale-90';
const ITEM = 'flex min-h-10 pointer-coarse:min-h-11 w-full items-center gap-3 rounded-small px-3 py-1 text-start '
  + 'text-label enabled:hover:bg-raised focus:bg-raised focus:outline-none enabled:active:bg-line disabled:opacity-70';

/** Six quick emoji and the full picker; the person's current one is ringed, and a tap on it takes it back. */
interface ReactBarProps {
  message: ChatMessage;
  /** Gets the emoji and where it stood on screen. */
  onReact: (emoji: string, from: DOMRect) => void;
  onMore: () => void;
}

const ReactBar = ({ message, onReact, onMore }: ReactBarProps) => {
  const mine = message.reactions?.find((reaction) => reaction.mine)?.emoji;
  return (
    <div role="group" aria-label={messageStrings.reactions} className={REACT_BAR}>
      {QUICK_REACTIONS.map((emoji) => (
        <button
          key={emoji} type="button" className={`${EMOJI} ${mine === emoji ? 'bg-accent/20 ring-1 ring-accent-fg' : ''}`}
          aria-label={mine === emoji ? `${emoji}, ${messageStrings.removeMine}` : emoji} aria-pressed={mine === emoji}
          onClick={(event) => onReact(emoji, event.currentTarget.getBoundingClientRect())}
        >
          {emoji}
        </button>
      ))}
      <button type="button" className={`${EMOJI} text-muted`} aria-label={messageStrings.moreEmoji} onClick={onMore}>
        <Icon icon={Plus} />
      </button>
    </div>
  );
};

/**
 * A message's actions beside its bubble: the reaction bar when it takes reactions, then what it allows, in order.
 * Escape, a press outside or a pick closes it.
 */
export const MessageMenu = ({ message, actions, anchor, reportable, onReact, onAction, onClose }: MessageMenuProps) => (
  <Popover anchor={anchor} label={messageStrings.actions} onClose={onClose}>
    <div className="w-72 max-w-full">
      {actions.react ? (
        <ReactBar
          message={message} onMore={() => onAction('moreEmoji')}
          onReact={(emoji, from) => {
            onClose();
            onReact(emoji, from);
          }}
        />
      ) : null}
      <div role="menu" aria-label={messageStrings.actions} className="pt-1">
        {entriesOf(message, actions, reportable).map((entry) => (
          <button
            key={entry.action} type="button" role="menuitem" onClick={() => onAction(entry.action)}
            className={`${ITEM} ${entry.danger ? 'text-danger' : 'text-fg'}`} disabled={Boolean(entry.waiting)}
          >
            <Icon icon={entry.icon} className={entry.danger ? '' : 'text-muted'} />
            <span className="min-w-0 flex-1">
              {entry.label}
              {entry.waiting ? <span className="block text-caption text-muted">{entry.waiting}</span> : null}
            </span>
          </button>
        ))}
      </div>
    </div>
  </Popover>
);
