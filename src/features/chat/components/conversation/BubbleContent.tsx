import { Forward } from 'lucide-react';
import { useMemo, type ReactNode } from 'react';
import { useNavigate } from 'react-router';

import { Icon } from '@/components/ui/Icon';
import type { ChatMessage, MemberInfo, Quote } from '@/sdk/types';

import { messageStrings } from '../../constants/messageStrings';
import type { Interactions } from '../../hooks/useInteractions';
import { EVERYONE } from '../../utils/mentionQuery';
import type { NamedMember } from '../../utils/messageFormat';
import { LinkPreviewCard } from './LinkPreviewCard';
import { MessageMeta } from './MessageMeta';
import { MessageText } from './MessageText';
import { QuoteCard } from './QuoteCard';

/** `@all` and `@everyone`, which an admin's message names every member with. */
const EVERYONE_NAMES: NamedMember[] = [
  { deviceId: EVERYONE.deviceId, name: 'all' },
  { deviceId: EVERYONE.deviceId, name: 'everyone' },
];

/** The members a message names, by their names in the room, and everyone when an admin named them all. */
const namedIn = (message: ChatMessage, members: readonly MemberInfo[]): NamedMember[] => {
  const named = members.filter((member) => message.mentions.includes(member.deviceId));
  return message.mentionsAll ? [...EVERYONE_NAMES, ...named] : named;
};

interface ContentProps {
  message: ChatMessage;
  interactions: Interactions | null;
  /** What the bubble draws beside its text, such as media, a poll or an event. */
  children?: ReactNode;
}

/** The text size of a message: larger for one, two or three emoji alone, as the core counts them. */
const textSize = (largeEmoji: number): string => {
  switch (largeEmoji) {
    case 1:
      return 'text-emoji-1';
    case 2:
      return 'text-emoji-2';
    case 3:
      return 'text-emoji-3';
    default:
      return 'text-body';
  }
};

/** The text of a message, with its time and tick at the end of its last line when they fit there. */
const TextWithMeta = ({ message, interactions }: ContentProps) => {
  const members = interactions?.members;
  const named = useMemo(() => namedIn(message, members ?? []), [message, members]);
  const openMember = interactions?.openMember;
  const onMention = openMember
    ? (deviceId: string) => (deviceId === EVERYONE.deviceId ? undefined : openMember(deviceId))
    : undefined;
  return (
    <p dir="auto" className={`relative whitespace-pre-wrap break-words select-text ${textSize(message.largeEmoji)}`}>
      {message.deleted ? (
        <span className="italic text-muted">{messageStrings.deleted}</span>
      ) : (
        <MessageText text={message.text} named={named} onMention={onMention} />
      )}
      <span aria-hidden className="invisible ms-2 inline-block"><MessageMeta message={message} /></span>
      <span className="absolute end-0 bottom-0"><MessageMeta message={message} /></span>
    </p>
  );
};

/** The text shows unless a poll, an event or a contact card carries it, or the message has only attachments. */
const showsText = (message: ChatMessage, carries: boolean): boolean =>
  message.deleted || (!message.poll && !message.event && !message.contact && (Boolean(message.text) || !carries));

/**
 * The message a bubble answers: a tap jumps to it in this conversation, or for a private reply opens the room it was
 * posted in at the message.
 */
const ReplyQuote = ({ quote, interactions }: { quote: Quote; interactions: Interactions | null }) => {
  const navigate = useNavigate();
  const origin = quote.origin;
  if (origin) {
    return <QuoteCard quote={quote} onOpen={() => void navigate(`/chat/${origin.roomId}/m/${quote.id}`)} />;
  }
  return <QuoteCard quote={quote} onOpen={interactions ? () => interactions.jumpTo(quote.id) : undefined} />;
};

/**
 * What a bubble holds, top to bottom: the Forwarded label, the message it answers, what it carries, and its text
 * with its time. A deleted message keeps only the words that say so.
 */
export const BubbleContent = ({ message, interactions, children }: ContentProps) => {
  const reply = message.replyTo;
  return (
    <>
      {message.forwarded && !message.deleted ? (
        <p className="mb-1 flex items-center gap-1 text-caption italic text-muted">
          <Icon icon={Forward} size="0.875rem" />
          {messageStrings.forwarded}
        </p>
      ) : null}
      {reply && !message.deleted ? <ReplyQuote quote={reply} interactions={interactions} /> : null}
      {message.linkPreview && !message.deleted ? <LinkPreviewCard preview={message.linkPreview} /> : null}
      {message.deleted ? null : children}
      {showsText(message, Boolean(children)) ? <TextWithMeta message={message} interactions={interactions} /> : (
        <p className="flex justify-end pt-1"><MessageMeta message={message} /></p>
      )}
      {message.unsupported ? <p className="mt-1 text-caption italic text-muted">{messageStrings.unsupported}</p> : null}
    </>
  );
};
