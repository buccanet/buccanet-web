import { PhotoAvatar } from '@/features/profile/components/PhotoAvatar';
import type { Activity, MemberInfo } from '@/sdk/types';

interface ActivityLinesProps {
  members: MemberInfo[];
  activity: Record<string, Activity>;
  me: string;
}

const others = ({ members, me }: ActivityLinesProps): MemberInfo[] =>
  members.filter((member) => member.deviceId !== me);

const names = (members: MemberInfo[]): string => members.map((member) => member.name).join(', ');

/** The members who read up to `seq`, as small avatars under the person's message. */
export const ReadBy = ({ seq, ...props }: ActivityLinesProps & { seq: number }) => {
  const readers = others(props).filter((member) => (props.activity[member.deviceId]?.readSeq ?? 0) >= seq);
  if (readers.length === 0) {
    return null;
  }
  return (
    <div className="flex items-center justify-end gap-1 pr-1" aria-label={`Read by ${names(readers)}`}>
      <span className="text-[11px] text-chalk-2">read by</span>
      {readers.map((member) => (
        <PhotoAvatar key={member.deviceId} name={member.name} kind={member.kind} photo={member.photo} size={16} />
      ))}
    </div>
  );
};

/** Who types now, under the conversation. */
export const TypingLine = (props: ActivityLinesProps) => {
  const typing = others(props).filter((member) => props.activity[member.deviceId]?.typing);
  if (typing.length === 0) {
    return null;
  }
  return (
    <p className="px-4 pb-1 text-xs italic text-chalk-2" aria-live="polite">
      {names(typing)} {typing.length === 1 ? 'is' : 'are'} typing…
    </p>
  );
};

/** What each agent at work says it does, such as `Claude · Drafting release notes`, under the conversation. */
export const StepLines = (props: ActivityLinesProps) => {
  const working = others(props).flatMap((member) => {
    const activity = props.activity[member.deviceId];
    return activity?.presence === 'working' && activity.step ? [{ member, step: activity.step }] : [];
  });
  if (working.length === 0) {
    return null;
  }
  return (
    <ul aria-label="Agents at work" aria-live="polite" className="space-y-0.5 px-4 pb-1">
      {working.map(({ member, step }) => (
        <li key={member.deviceId} className="flex items-center gap-1.5 truncate font-mono text-xs text-agent">
          <span aria-hidden className="inline-block size-1.5 shrink-0 animate-pulse rounded-full bg-agent" />
          <span className="truncate">{member.name} · {step}</span>
        </li>
      ))}
    </ul>
  );
};
