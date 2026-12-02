import { Avatar } from '@/components/ui/Avatar';
import type { Activity, MemberInfo } from '@/sdk/types';

interface ActivityLinesProps {
  members: MemberInfo[];
  activity: Record<string, Activity>;
  me: string;
}

const others = ({ members, me }: ActivityLinesProps): MemberInfo[] => members.filter((member) => member.deviceId !== me);

/** The members who read up to `seq`, as small avatars under the person's message. */
export const ReadBy = ({ seq, ...props }: ActivityLinesProps & { seq: number }) => {
  const readers = others(props).filter((member) => (props.activity[member.deviceId]?.readSeq ?? 0) >= seq);
  if (readers.length === 0) {
    return null;
  }
  return (
    <div className="flex items-center justify-end gap-1 pr-1" aria-label={`Read by ${readers.map((member) => member.name).join(', ')}`}>
      <span className="text-[11px] text-chalk-2">read by</span>
      {readers.map((member) => <Avatar key={member.deviceId} name={member.name} kind={member.kind} size={16} />)}
    </div>
  );
};

/** Who types now, under the conversation. */
export const TypingLine = (props: ActivityLinesProps) => {
  const typing = others(props).filter((member) => props.activity[member.deviceId]?.typing);
  if (typing.length === 0) {
    return null;
  }
  const names = typing.map((member) => member.name).join(', ');
  return <p className="px-4 pb-1 text-xs italic text-chalk-2" aria-live="polite">{names} {typing.length === 1 ? 'is' : 'are'} typing…</p>;
};
