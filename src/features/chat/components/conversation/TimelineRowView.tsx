import { common } from '@/i18n/common';
import { formatClock, formatDayLabel } from '@/i18n/dates';
import type { Activity, MemberInfo } from '@/sdk/types';

import { conversationStrings } from '../../constants/conversationStrings';
import { messageStrings } from '../../constants/messageStrings';
import type { TimelineRow } from '../../utils/timelineRows';
import { ReadBy } from '../ActivityLines';
import { Bubble, BubbleReactions, type BubbleActions } from './Bubble';
import { MessageExtras } from './MessageExtras';
import { SystemLine } from './SystemLine';

/** What every row of one conversation shares. */
export interface RowContext {
  me: string;
  today: Date;
  members: MemberInfo[];
  activity?: Record<string, Activity>;
  /** The seq of the person's latest message, which shows who read it. */
  lastOwnSeq: number | undefined;
  photos: Map<string, string | null | undefined>;
  actionsOf: (row: Extract<TimelineRow, { kind: 'message' }>) => BubbleActions;
}

const DayLabel = ({ day, today }: { day: Date; today: Date }) => (
  <div className="flex justify-center pt-4 pb-1">
    <span className="rounded-full border border-line bg-surface px-3 py-1 text-caption text-muted">
      {formatDayLabel(day, today)}
    </span>
  </div>
);

const UnreadLine = () => (
  <div role="separator" className="flex items-center gap-3 pt-4 pb-1 text-caption font-semibold text-accent-fg">
    <span className="h-px flex-1 bg-accent-fg/40" />
    {conversationStrings.unread}
    <span className="h-px flex-1 bg-accent-fg/40" />
  </div>
);

const MessageRow = ({ row, context }: { row: Extract<TimelineRow, { kind: 'message' }>; context: RowContext }) => {
  const { message } = row;
  const { me, members, activity, lastOwnSeq } = context;
  const actions = context.actionsOf(row);
  const author = message.own ? common.you : message.authorName;
  const label = messageStrings.messageLabel(author, formatClock(new Date(message.at)));
  return (
    <div
      role="article" aria-label={label} className={row.startsGroup ? 'pt-3' : 'pt-1'}
    >
      <Bubble
        message={message} startsGroup={row.startsGroup}
        mentionsMe={message.mentions.includes(me) || Boolean(message.mentionsAll && !message.own)}
        photo={context.photos.get(message.senderDeviceId)} {...actions}
        extras={<MessageExtras message={message} />}
      />
      <BubbleReactions message={message} />
      {activity && message.own && message.seq > 0 && message.seq === lastOwnSeq ? (
        <ReadBy seq={message.seq} members={members} activity={activity} me={me} />
      ) : null}
    </div>
  );
};

/**
 * One row of a conversation: an older page on its way, a day, the start of unread messages, what happened to the
 * room, or a message.
 */
export const TimelineRowView = ({ row, context }: { row: TimelineRow; context: RowContext }) => {
  switch (row.kind) {
    case 'older':
      return <p className="py-3 text-center text-caption text-muted">{conversationStrings.loadingOlder}</p>;
    case 'day':
      return <DayLabel day={row.day} today={context.today} />;
    case 'unread':
      return <UnreadLine />;
    case 'message':
      return <MessageRow row={row} context={context} />;
    case 'system':
      return <SystemLine message={row.message} me={context.me} />;
  }
};
