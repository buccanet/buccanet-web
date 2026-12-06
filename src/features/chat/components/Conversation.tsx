import { useLayoutEffect, useRef, useState } from 'react';

import { Menu } from '@/components/ui/Menu';
import { PhotoAvatar } from '@/features/profile/components/PhotoAvatar';
import { ReportDialog } from '@/features/report/components/ReportDialog';
import { messageTarget, type ReportTarget } from '@/features/report/utils/reportTarget';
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
  /** Opens the report of this message; absent for a message the person cannot report. */
  onReport?: () => void;
}

/** Shown on hover or focus with a mouse, and always on a touch screen. */
const ACTIONS = 'self-center opacity-0 group-hover:opacity-100 focus-visible:opacity-100 pointer-coarse:opacity-100';

/** A message that names the reader with `@` carries a ring. Another person's message offers its actions beside it. */
const Bubble = ({ message, showAuthor, me, photo, onReport }: BubbleProps) => {
  const author = message.authorKind === 'agent' ? 'font-mono text-agent' : 'text-signal';
  return (
    <div className={`group flex gap-2.5 ${message.own ? 'flex-row-reverse' : ''}`}>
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
      {onReport ? (
        <Menu label="Message actions" className={ACTIONS} items={[{ label: 'Report message', onSelect: onReport }]} />
      ) : null}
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
  const [reporting, setReporting] = useState<ReportTarget | null>(null);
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
  const ownPerson = members.find((member) => member.deviceId === me)?.personId ?? null;
  const reportOf = (message: ChatMessage): (() => void) | undefined => {
    const target = messageTarget(message, members, ownPerson);
    return target ? () => setReporting(target) : undefined;
  };
  return (
    <div className="scroll-thin flex flex-1 flex-col gap-1.5 overflow-y-auto px-4 py-5">
      {messages.map((message, index) => (
        <div key={message.seq} className="space-y-1">
          <Bubble
            message={message} me={me} photo={photos.get(message.senderDeviceId)}
            showAuthor={messages[index - 1]?.senderDeviceId !== message.senderDeviceId} onReport={reportOf(message)}
          />
          {activity && message.seq === lastOwn ? (
            <ReadBy seq={message.seq} members={members} activity={activity} me={me} />
          ) : null}
        </div>
      ))}
      <div ref={end} />
      {reporting ? <ReportDialog target={reporting} onClose={() => setReporting(null)} /> : null}
    </div>
  );
};
