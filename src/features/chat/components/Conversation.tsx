import { useLayoutEffect, useRef } from 'react';

import { PhotoAvatar } from '@/features/profile/components/PhotoAvatar';
import type { Activity, ChatMessage, MemberInfo } from '@/sdk/types';

import { ReadBy } from './ActivityLines';

const time = (iso: string): string => new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

const bubbleClass = (message: ChatMessage, me: string): string =>
  [
    'max-w-[78%] rounded-2xl px-3.5 py-2',
    message.own ? 'rounded-tr-md bg-own' : 'rounded-tl-md bg-ink-3',
    message.shared ? 'opacity-70' : '',
    message.unreadable ? 'italic text-danger' : '',
    message.mentions.includes(me) ? 'ring-1 ring-signal' : '',
  ].join(' ');

interface BubbleProps {
  message: ChatMessage;
  showAuthor: boolean;
  me: string;
  /** The author's photo id, while the author is a member. */
  photo: string | null | undefined;
}

/** A message that names the reader with `@` carries a ring. */
const Bubble = ({ message, showAuthor, me, photo }: BubbleProps) => {
  const author = message.authorKind === 'agent' ? 'font-mono text-agent' : 'text-signal';
  return (
    <div className={`flex gap-2.5 ${message.own ? 'flex-row-reverse' : ''}`}>
      {!message.own && showAuthor ? (
        <PhotoAvatar name={message.authorName} kind={message.authorKind} photo={photo} size={30} />
      ) : null}
      {!message.own && !showAuthor ? <span className="w-[30px] shrink-0" /> : null}
      <div className={bubbleClass(message, me)}>
        {showAuthor && !message.own ? (
          <p className={`mb-0.5 text-xs font-semibold ${author}`}>{message.authorName}</p>
        ) : null}
        <p className="whitespace-pre-wrap break-words text-[15px] leading-relaxed">{message.text}</p>
        <p className="mt-0.5 text-right text-[11px] text-chalk-2">
          {message.shared ? 'shared · ' : ''}{time(message.at)}
        </p>
      </div>
    </div>
  );
};

interface ConversationProps {
  messages: ChatMessage[];
  me: string;
  /** The room's members, for their photos and for who read the person's last message. */
  members: MemberInfo[];
  /** What the members do; with it, the person's last message shows who read it. */
  activity?: Record<string, Activity>;
}

export const Conversation = ({ messages, me, members, activity }: ConversationProps) => {
  const end = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    end.current?.scrollIntoView({ block: 'end' });
  }, [messages.length]);
  if (messages.length === 0) {
    return (
      <div className="grid flex-1 place-items-center p-6 text-sm text-chalk-2">
        No message yet. Say hello, or invite an agent.
      </div>
    );
  }
  const lastOwn = messages.findLast((message) => message.own)?.seq;
  const photos = new Map(members.map((member) => [member.deviceId, member.photo]));
  return (
    <div className="scroll-thin flex flex-1 flex-col gap-1.5 overflow-y-auto px-4 py-5">
      {messages.map((message, index) => (
        <div key={message.seq} className="space-y-1">
          <Bubble
            message={message} me={me} photo={photos.get(message.senderDeviceId)}
            showAuthor={messages[index - 1]?.senderDeviceId !== message.senderDeviceId}
          />
          {activity && message.seq === lastOwn ? (
            <ReadBy seq={message.seq} members={members} activity={activity} me={me} />
          ) : null}
        </div>
      ))}
      <div ref={end} />
    </div>
  );
};
