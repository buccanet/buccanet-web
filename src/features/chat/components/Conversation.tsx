import { useLayoutEffect, useRef } from 'react';

import { Avatar } from '@/components/ui/Avatar';
import type { Activity, ChatMessage, MemberInfo } from '@/sdk/types';

import { ReadBy } from './ActivityLines';

const time = (iso: string): string => new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

/** A message that names the reader with `@` carries a ring. */
const Bubble = ({ message, showAuthor, me }: { message: ChatMessage; showAuthor: boolean; me: string }) => (
  <div className={`flex gap-2.5 ${message.own ? 'flex-row-reverse' : ''}`}>
    {!message.own ? (showAuthor ? <Avatar name={message.authorName} kind={message.authorKind} size={30} /> : <span className="w-[30px] shrink-0" />) : null}
    <div className={`max-w-[78%] rounded-2xl px-3.5 py-2 ${message.own ? 'rounded-tr-md bg-own' : 'rounded-tl-md bg-ink-3'} ${message.shared ? 'opacity-70' : ''} ${message.unreadable ? 'italic text-danger' : ''} ${message.mentions.includes(me) ? 'ring-1 ring-signal' : ''}`}>
      {showAuthor && !message.own ? (
        <p className={`mb-0.5 text-xs font-semibold ${message.authorKind === 'agent' ? 'font-mono text-agent' : 'text-signal'}`}>{message.authorName}</p>
      ) : null}
      <p className="whitespace-pre-wrap break-words text-[15px] leading-relaxed">{message.text}</p>
      <p className="mt-0.5 text-right text-[11px] text-chalk-2">{message.shared ? 'shared · ' : ''}{time(message.at)}</p>
    </div>
  </div>
);

interface ConversationProps {
  messages: ChatMessage[];
  me: string;
  /** The room's members and what they do, to show who read the person's last message. */
  readers?: { members: MemberInfo[]; activity: Record<string, Activity> };
}

export const Conversation = ({ messages, me, readers }: ConversationProps) => {
  const end = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    end.current?.scrollIntoView({ block: 'end' });
  }, [messages.length]);
  if (messages.length === 0) {
    return <div className="grid flex-1 place-items-center p-6 text-sm text-chalk-2">No message yet. Say hello, or invite an agent.</div>;
  }
  const lastOwn = messages.findLast((message) => message.own)?.seq;
  return (
    <div className="scroll-thin flex flex-1 flex-col gap-1.5 overflow-y-auto px-4 py-5">
      {messages.map((message, index) => (
        <div key={message.seq} className="space-y-1">
          <Bubble message={message} me={me} showAuthor={messages[index - 1]?.senderDeviceId !== message.senderDeviceId} />
          {readers && message.seq === lastOwn ? <ReadBy seq={message.seq} members={readers.members} activity={readers.activity} me={me} /> : null}
        </div>
      ))}
      <div ref={end} />
    </div>
  );
};
