import { useCallback, useMemo, useRef, useState } from 'react';
import { ArrowDown } from 'lucide-react';
import { Virtualizer } from 'virtua';

import { Icon } from '@/components/ui/Icon';
import { useToday } from '@/i18n/useToday';
import { ReportDialog } from '@/features/report/components/ReportDialog';
import { messageTarget, type ReportTarget } from '@/features/report/utils/reportTarget';
import type { Activity, MemberInfo } from '@/sdk/types';
import { useSession } from '@/sdk/useBuccanet';

import { discardMessage, retryMessage } from '../actions';
import { conversationStrings } from '../constants/conversationStrings';
import { useConversationScroll } from '../hooks/useConversationScroll';
import { useTimeline, type Timeline } from '../hooks/useTimeline';
import { timelineRows, type TimelineRow } from '../utils/timelineRows';
import { ActivityStrip } from './ActivityLines';
import { TimelineRowView, type RowContext } from './conversation/TimelineRowView';

interface ConversationProps {
  roomId: string;
  timeline: Timeline;
  me: string;
  /** The room's members, for their photos, for reports and for who read the person's last message. */
  members: MemberInfo[];
  /** What the members do; with it, the conversation shows who types and who read. */
  activity?: Record<string, Activity>;
  /** The person had read up to this seq when the room opened, or null to show no unread line. */
  readSeqAtOpen: number | null;
}

/** The button back to the latest messages, with how many arrived while the person read older ones. */
const JumpToLatest = ({ unseen, onJump }: { unseen: number; onJump: () => void }) => (
  <button
    type="button" onClick={onJump}
    aria-label={unseen > 0 ? conversationStrings.newMessages(unseen) : conversationStrings.jumpToLatest}
    className="enter-overlay absolute end-4 bottom-12 z-10 flex h-11 items-center gap-2 rounded-full border border-line
      bg-surface px-3 text-label text-fg shadow-overlay transition hover:bg-raised active:bg-line"
  >
    {unseen > 0 ? <span className="font-semibold text-accent-fg">{conversationStrings.newMessages(unseen)}</span> : null}
    <Icon icon={ArrowDown} />
  </button>
);

/** The context every row reads: who the person is, the members' photos, and what each message offers. */
const useRowContext = (props: ConversationProps, report: (target: ReportTarget) => void): RowContext => {
  const { roomId, timeline, me, members, activity } = props;
  const session = useSession();
  const today = useToday();
  const ownPerson = members.find((member) => member.deviceId === me)?.personId ?? null;
  const actionsOf = useCallback((row: Extract<TimelineRow, { kind: 'message' }>) => {
    const target = messageTarget(row.message, members, ownPerson);
    return {
      onReport: target ? () => report(target) : undefined,
      onRetry: () => void retryMessage(session, roomId, row.message.id).then(timeline.put),
      onDiscard: () => void discardMessage(session, roomId, row.message.id).then(() => timeline.remove(row.message.id)),
    };
  }, [members, ownPerson, report, session, roomId, timeline.put, timeline.remove]);
  return {
    me, today, members, activity, actionsOf,
    lastOwnSeq: timeline.messages.findLast((message) => message.own && message.seq > 0)?.seq,
    photos: new Map(members.map((member) => [member.deviceId, member.photo])),
  };
};

/**
 * A room's conversation. Only the rows near the view are mounted; older pages load as the person nears the top while
 * the view stays on the same message; new messages follow the person only while they read the latest ones.
 */
export const Conversation = (props: ConversationProps) => {
  const { timeline, readSeqAtOpen, members, activity, me } = props;
  const scroller = useRef<HTMLDivElement>(null);
  const [reporting, setReporting] = useState<ReportTarget | null>(null);
  const rows = useMemo(
    () => timelineRows(timeline.messages, { moreBefore: timeline.moreBefore, readSeqAtOpen }),
    [timeline.messages, timeline.moreBefore, readSeqAtOpen],
  );
  const scroll = useConversationScroll({ scroller, rows, ...timeline });
  const context = useRowContext(props, setReporting);
  if (timeline.ready && rows.length === 0) {
    return <div className="grid flex-1 place-items-center p-6 text-label text-muted">{conversationStrings.empty}</div>;
  }
  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      <div
        ref={scroller} role="log" aria-label={conversationStrings.label} tabIndex={0}
        className="scroll-thin flex flex-1 flex-col overflow-y-auto px-4 [overflow-anchor:none]"
      >
        <div className="mt-auto pt-4 pb-12">
          <Virtualizer
            ref={scroll.list} scrollRef={scroller} data={rows} shift={timeline.prepended}
            onScroll={scroll.onScroll} onResize={scroll.onResize}
          >
            {(row) => <TimelineRowView key={row.key} row={row} context={context} />}
          </Virtualizer>
        </div>
      </div>
      {activity ? <ActivityStrip members={members} activity={activity} me={me} /> : null}
      {scroll.following ? null : <JumpToLatest unseen={scroll.unseen} onJump={() => scroll.toLatest(true)} />}
      {reporting ? <ReportDialog target={reporting} onClose={() => setReporting(null)} /> : null}
    </div>
  );
};

interface RoomConversationProps {
  roomId: string;
  me: string;
  members: MemberInfo[];
}

/** A conversation that reads its own history, for a page that writes to the room another way. */
export const RoomConversation = ({ roomId, me, members }: RoomConversationProps) => {
  const timeline = useTimeline(roomId, 0);
  return <Conversation roomId={roomId} timeline={timeline} me={me} members={members} readSeqAtOpen={null} />;
};
