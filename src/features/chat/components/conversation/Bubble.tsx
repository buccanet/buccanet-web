import { useRef, type MouseEvent, type ReactNode } from 'react';
import { Check, Copy, Ellipsis, Reply } from 'lucide-react';

import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { IconButton } from '@/components/ui/IconButton';
import { Menu } from '@/components/ui/Menu';
import { PhotoAvatar } from '@/features/profile/components/PhotoAvatar';
import type { ChatMessage } from '@/sdk/types';

import { conversationStrings } from '../../constants/conversationStrings';
import { messageStrings } from '../../constants/messageStrings';
import { useBubbleGestures } from '../../hooks/useBubbleGestures';
import { QUICK_REACTIONS, useInteractions, type Interactions } from '../../hooks/useInteractions';
import { BubbleContent } from './BubbleContent';
import { ReactionPills } from './ReactionPills';

/** What the person can do with a message the relay refused. */
export interface BubbleActions {
  onRetry: () => void;
  onDiscard: () => void;
}

interface BubbleProps extends BubbleActions {
  message: ChatMessage;
  /** The first message of a run of one author shows the author and the bubble's corner. */
  startsGroup: boolean;
  /** The message names the reader with `@`, or names everyone. */
  mentionsMe: boolean;
  /** The author's photo id, while the author is a member. */
  photo: string | null | undefined;
  /** Media, a poll or an event the bubble shows above its text. */
  extras?: ReactNode;
}

/** Shown on hover or focus with a mouse; its 44 px target overlaps the rows around it, never spacing the bubbles. */
const ACTIONS = '-my-2 self-center opacity-0 group-hover:opacity-100 focus-visible:opacity-100 pointer-coarse:hidden';

const bubbleClass = ({ message, startsGroup, mentionsMe }: BubbleProps, glowing: boolean): string => [
  'min-w-0 max-w-[78%] rounded-bubble px-3 py-2 transition-transform',
  message.own ? 'bg-bubble-own' : 'bg-bubble',
  startsGroup && message.own ? 'rounded-se-small' : '',
  startsGroup && !message.own ? 'rounded-ss-small' : '',
  message.shared ? 'opacity-70' : '',
  message.unreadable ? 'italic text-danger' : '',
  mentionsMe ? 'ring-1 ring-accent-fg' : '',
  glowing ? 'glow' : '',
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

/** The round mark of a message while the person picks several. */
const SelectMark = ({ on }: { on: boolean }) => (
  <span
    aria-hidden
    className={`grid size-5 shrink-0 place-items-center self-center rounded-full border-2 ${
      on ? 'border-accent bg-accent text-on-accent' : 'border-muted'}`}
  >
    {on ? <Icon icon={Check} size="0.75rem" /> : null}
  </span>
);

/** The actions button of a bubble: the message's actions in a conversation that has them, else Copy only. */
const ActionsButton = ({ message, interactions, anchor }: {
  message: ChatMessage; interactions: Interactions | null; anchor: () => DOMRect | undefined;
}) => {
  if (!interactions) {
    const copy = () => void navigator.clipboard.writeText(message.text);
    const items = [{ label: messageStrings.copy, icon: Copy, onSelect: copy }];
    return <Menu label={messageStrings.actions} className={ACTIONS} items={items} />;
  }
  return (
    <IconButton
      icon={Ellipsis} label={messageStrings.actions} aria-haspopup="menu" className={ACTIONS}
      active={interactions.menuFor === message.id}
      onClick={() => {
        const rect = anchor();
        if (rect) {
          interactions.openMenu(message, rect);
        }
      }}
    />
  );
};

/** The reply arrow a swipe uncovers, lit once letting go prepares the reply. */
const SwipeHint = ({ armed }: { armed: boolean }) => (
  <span aria-hidden className={`absolute start-0 top-1/2 -translate-y-1/2 ${armed ? 'text-accent-fg' : 'text-muted'}`}>
    <Icon icon={Reply} />
  </span>
);

/** The author's photo on the first message of a run, its place kept on the others. */
const AuthorPhoto = ({ message, startsGroup, photo }: Pick<BubbleProps, 'message' | 'startsGroup' | 'photo'>) => {
  if (message.own) {
    return null;
  }
  return startsGroup
    ? <PhotoAvatar name={message.authorName} kind={message.authorKind} photo={photo} size={32} />
    : <span aria-hidden className="w-8 shrink-0" />;
};

/** The press handlers of a bubble: a press picks it while the person selects, gestures open or react otherwise. */
const useBubblePress = (message: ChatMessage, interactions: Interactions | null, anchor: () => DOMRect | undefined) => {
  const gestures = useBubbleGestures({
    enabled: Boolean(interactions) && !interactions?.selecting && !message.system,
    onMenu: () => {
      const rect = anchor();
      if (rect && interactions) {
        interactions.openMenu(message, rect);
      }
    },
    onDoubleTap: () => interactions?.react(message, QUICK_REACTIONS[0]),
    onSwipeReply: () => interactions?.reply(message),
  });
  const onClickCapture = (event: MouseEvent) => {
    if (interactions?.selecting) {
      event.preventDefault();
      event.stopPropagation();
      interactions.toggleSelected(message);
    }
  };
  return { gestures, onClickCapture };
};

/**
 * One message. Its time and tick sit at the end of its last line when they fit there. A right click, a long press or
 * the hover button open its actions beside it while the rest of the conversation dims; a swipe to the right
 * prepares a reply and a double tap reacts. While the person picks messages, a press picks this one.
 */
export const Bubble = (props: BubbleProps) => {
  const { message, startsGroup, extras } = props;
  const interactions = useInteractions();
  const surface = useRef<HTMLDivElement>(null);
  const anchor = () => surface.current?.getBoundingClientRect();
  const { gestures, onClickCapture } = useBubblePress(message, interactions, anchor);
  const selected = interactions?.selected.has(message.id) ?? false;
  const dimmed = Boolean(interactions?.menuFor && interactions.menuFor !== message.id);
  return (
    <div
      className={`group relative flex items-start gap-2 transition-opacity ${message.own ? 'flex-row-reverse' : ''} ${
        dimmed ? 'opacity-40' : ''} ${interactions?.selecting ? 'cursor-pointer' : ''}`}
      onClickCapture={onClickCapture} aria-selected={interactions?.selecting ? selected : undefined}
    >
      {interactions?.selecting ? <SelectMark on={selected} /> : null}
      <AuthorPhoto {...props} />
      {gestures.offset > 0 ? <SwipeHint armed={gestures.armed} /> : null}
      <div
        ref={surface} className={bubbleClass(props, interactions?.highlight === message.id)}
        style={gestures.offset > 0 ? { transform: `translateX(${gestures.offset}px)` } : undefined}
        {...gestures.handlers}
      >
        {startsGroup && !message.own ? (
          <p className={`mb-1 text-caption font-semibold ${authorClass(message)}`}>{message.authorName}</p>
        ) : null}
        <BubbleContent message={message} interactions={interactions}>{extras}</BubbleContent>
        {message.delivery === 'failed' ? <Failed {...props} /> : null}
      </div>
      {interactions?.selecting ? null : <ActionsButton message={message} interactions={interactions} anchor={anchor} />}
    </div>
  );
};

/** The reactions under a bubble, which open who reacted. */
export const BubbleReactions = ({ message }: { message: ChatMessage }) => {
  const interactions = useInteractions();
  return <ReactionPills message={message} onOpen={() => interactions?.openReactions(message)} />;
};
