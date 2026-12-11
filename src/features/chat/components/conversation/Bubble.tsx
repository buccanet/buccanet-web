import { Copy, Flag } from 'lucide-react';

import { Button } from '@/components/ui/Button';
import { Menu, type MenuItem } from '@/components/ui/Menu';
import { PhotoAvatar } from '@/features/profile/components/PhotoAvatar';
import type { ChatMessage } from '@/sdk/types';

import { conversationStrings } from '../../constants/conversationStrings';
import { MessageMeta } from './MessageMeta';
import { MessageText } from './MessageText';

/** What the person can do with one message from the conversation. */
export interface BubbleActions {
  /** Opens the report of this message; absent for a message the person cannot report. */
  onReport?: () => void;
  onRetry: () => void;
  onDiscard: () => void;
}

interface BubbleProps extends BubbleActions {
  message: ChatMessage;
  /** The first message of a run of one author shows the author and the bubble's corner. */
  startsGroup: boolean;
  /** The message names the reader with `@`. */
  mentionsMe: boolean;
  /** The author's photo id, while the author is a member. */
  photo: string | null | undefined;
}

/** Shown on hover or focus with a mouse, and always on a touch screen. */
/** Its 44 px target overlaps the rows around it, so it never spaces out the bubbles. */
const ACTIONS = '-my-2 self-center opacity-0 group-hover:opacity-100 focus-visible:opacity-100 pointer-coarse:opacity-100';

const bubbleClass = ({ message, startsGroup, mentionsMe }: BubbleProps): string => [
  'min-w-0 max-w-[78%] rounded-bubble px-3 py-2',
  message.own ? 'bg-bubble-own' : 'bg-bubble',
  startsGroup && message.own ? 'rounded-se-small' : '',
  startsGroup && !message.own ? 'rounded-ss-small' : '',
  message.shared ? 'opacity-70' : '',
  message.unreadable ? 'italic text-danger' : '',
  mentionsMe ? 'ring-1 ring-accent-fg' : '',
].join(' ');

const authorClass = (message: ChatMessage): string =>
  message.authorKind === 'agent' ? 'font-mono text-agent' : 'text-accent-fg';

/** A message the relay refused: its reason, and the way to send it again or let it go. */
const Failed = ({ message, onRetry, onDiscard }: Pick<BubbleProps, 'message' | 'onRetry' | 'onDiscard'>) => (
  <div className="mt-2 flex flex-wrap items-center gap-2 border-t border-line pt-2">
    <p role="alert" className="min-w-0 flex-1 text-caption text-danger">
      {conversationStrings.refused(message.failure ?? '')}
    </p>
    <Button size="tiny" variant="outline" onClick={onRetry}>{conversationStrings.retry}</Button>
    <Button size="tiny" variant="ghost" onClick={onDiscard}>{conversationStrings.discard}</Button>
  </div>
);

const menuItems = (message: ChatMessage, onReport?: () => void): MenuItem[] => {
  const copyText = () => void navigator.clipboard.writeText(message.text);
  const copy = { label: conversationStrings.copyText, icon: Copy, onSelect: copyText };
  return onReport ? [copy, { label: conversationStrings.report, icon: Flag, onSelect: onReport }] : [copy];
};

/**
 * One message. Its time and tick sit at the end of its last line when they fit there, and on a line of their own
 * when they do not: an invisible copy of them closes the text and keeps their room.
 */
export const Bubble = (props: BubbleProps) => {
  const { message, startsGroup, photo, onReport } = props;
  return (
    <div className={`group flex items-start gap-2 ${message.own ? 'flex-row-reverse' : ''}`}>
      {!message.own && startsGroup ? (
        <PhotoAvatar name={message.authorName} kind={message.authorKind} photo={photo} size={32} />
      ) : null}
      {!message.own && !startsGroup ? <span aria-hidden className="w-8 shrink-0" /> : null}
      <div className={bubbleClass(props)}>
        {startsGroup && !message.own ? (
          <p className={`mb-1 text-caption font-semibold ${authorClass(message)}`}>{message.authorName}</p>
        ) : null}
        <p className="relative whitespace-pre-wrap break-words text-body select-text">
          <MessageText text={message.text} />
          <span aria-hidden className="invisible ms-2 inline-block"><MessageMeta message={message} /></span>
          <span className="absolute end-0 bottom-0"><MessageMeta message={message} /></span>
        </p>
        {message.delivery === 'failed' ? <Failed {...props} /> : null}
      </div>
      <Menu label={conversationStrings.actions} className={ACTIONS} items={menuItems(message, onReport)} />
    </div>
  );
};
