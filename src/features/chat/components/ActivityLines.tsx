import { PhotoAvatar } from '@/features/profile/components/PhotoAvatar';
import type { Activity, MemberInfo } from '@/sdk/types';

import { conversationStrings } from '../constants/conversationStrings';

interface ActivityLinesProps {
  members: MemberInfo[];
  activity: Record<string, Activity>;
  me: string;
}

/** The members of other persons: the person's own devices neither type to it nor read for it. */
const others = ({ members, me }: ActivityLinesProps): MemberInfo[] =>
  members.filter((member) => member.deviceId !== me && !member.own);

/** The members who read up to `seq`, as small avatars under the person's message. */
export const ReadBy = ({ seq, ...props }: ActivityLinesProps & { seq: number }) => {
  const readers = others(props).filter((member) => (props.activity[member.deviceId]?.readSeq ?? 0) >= seq);
  if (readers.length === 0) {
    return null;
  }
  return (
    <div
      className="flex items-center justify-end gap-1 pe-1 pt-1"
      aria-label={conversationStrings.readBy(readers.map((member) => member.name))}
    >
      <span className="text-caption text-muted">{conversationStrings.readByShort}</span>
      {readers.map((member) => (
        <PhotoAvatar key={member.deviceId} name={member.name} kind={member.kind} photo={member.photo} size={16} />
      ))}
    </div>
  );
};

/** Who records a voice message now, and who types, each said apart. */
const TypingLine = (props: ActivityLinesProps) => {
  const recording = others(props).filter((member) => props.activity[member.deviceId]?.recording);
  const typing = others(props).filter((member) =>
    props.activity[member.deviceId]?.typing && !props.activity[member.deviceId]?.recording);
  return (
    <>
      {recording.length > 0 ? (
        <p className="truncate text-caption italic text-muted">
          {conversationStrings.recording(recording.map((member) => member.name))}
        </p>
      ) : null}
      {typing.length > 0 ? (
        <p className="truncate text-caption italic text-muted">
          {conversationStrings.typing(typing.map((member) => member.name))}
        </p>
      ) : null}
    </>
  );
};

/** What each agent at work says it does, such as `Claude · Drafting release notes`. */
const StepLines = (props: ActivityLinesProps) => {
  const working = others(props).flatMap((member) => {
    const activity = props.activity[member.deviceId];
    return activity?.presence === 'working' && activity.step ? [{ member, step: activity.step }] : [];
  });
  if (working.length === 0) {
    return null;
  }
  return (
    <ul aria-label={conversationStrings.agentsAtWork}>
      {working.map(({ member, step }) => (
        <li key={member.deviceId} className="flex items-center gap-2 truncate font-mono text-caption text-agent">
          <span aria-hidden className="inline-block size-2 shrink-0 animate-pulse rounded-full bg-agent" />
          <span className="truncate">{member.name} · {step}</span>
        </li>
      ))}
    </ul>
  );
};

/**
 * Who types and what agents do, laid over the foot of the conversation in a strip the list always keeps free, so
 * a line that comes or goes never moves a message. Screen readers hear each change.
 */
export const ActivityStrip = (props: ActivityLinesProps) => (
  <div
    aria-live="polite"
    className="pointer-events-none absolute inset-x-0 bottom-0 space-y-1 bg-gradient-to-t from-canvas px-4 pb-2 pt-4"
  >
    <StepLines {...props} />
    <TypingLine {...props} />
  </div>
);
