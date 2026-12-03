import { useState } from 'react';

import { Avatar } from '@/components/ui/Avatar';
import { PhotoAvatar } from '@/features/profile/components/PhotoAvatar';
import { Button } from '@/components/ui/Button';
import type { MemberInfo, PendingJoin, RoomInfo } from '@/sdk/types';
import { useBuccanet, useSession } from '@/sdk/useBuccanet';

import { decide } from '../actions';
import { useMemberActions } from '../hooks/useMemberActions';
import { memberCount } from '../utils/memberCount';
import { PresenceDot } from './PresenceDot';

interface MembersPanelProps {
  room: RoomInfo;
  pending: PendingJoin[];
  me: string;
}

const PendingRow = ({ request }: { request: PendingJoin }) => {
  const session = useSession();
  const [busy, setBusy] = useState(false);
  const act = async (approve: boolean) => {
    setBusy(true);
    await decide(session, request.roomId, request.requestId, approve).finally(() => setBusy(false));
  };
  return (
    <li className="space-y-2 rounded-xl border border-warn/40 bg-warn/5 p-3">
      <div className="flex items-center gap-2.5">
        <Avatar name={request.name} kind={request.kind} size={28} />
        <span className="min-w-0 flex-1 truncate text-sm">{request.name} asks to join</span>
      </div>
      <div className="flex gap-2">
        <Button className="h-8 flex-1" disabled={busy} onClick={() => void act(true)}>Let in</Button>
        <Button className="h-8 flex-1" variant="outline" disabled={busy} onClick={() => void act(false)}>
          Decline
        </Button>
      </div>
    </li>
  );
};

type MemberActions = ReturnType<typeof useMemberActions>;

/** What the person can do with a member, under its name. */
const MemberButtons = ({ member, actions }: { member: MemberInfo; actions: MemberActions }) => {
  const props = { variant: 'ghost', className: 'h-7 px-2 text-[11px]', disabled: actions.busy } as const;
  if (!actions.canMessage && !actions.canAdd && !actions.canManage) {
    return null;
  }
  return (
    <div className="flex flex-wrap gap-1 pl-[52px]">
      {actions.canMessage ? <Button {...props} onClick={() => void actions.message()}>Message</Button> : null}
      {actions.canAdd ? <Button {...props} onClick={() => void actions.add()}>Add contact</Button> : null}
      {actions.canManage ? (
        <Button {...props} onClick={() => void actions.toggleAdmin()}>
          {member.admin ? 'Remove admin' : 'Make admin'}
        </Button>
      ) : null}
    </div>
  );
};

/** One member: its presence, name and role, then what the person can do with it. */
const MemberRow = ({ room, member, me }: { room: RoomInfo; member: MemberInfo; me: string }) => {
  const state = useBuccanet();
  const actions = useMemberActions(room, member, me);
  const heard = state.activity[room.roomId]?.[member.deviceId]?.presence ?? 'offline';
  const presence = member.deviceId === me ? (state.live ? 'online' : 'offline') : heard;
  return (
    <li className="space-y-1 py-1.5">
      <div className="flex items-center gap-2.5">
        <PhotoAvatar name={member.name} kind={member.kind} photo={member.photo} size={30} />
        <PresenceDot presence={presence} />
        <span className={`min-w-0 flex-1 truncate text-sm ${member.kind === 'agent' ? 'font-mono' : ''}`}>
          {member.name}
          {member.deviceId === me ? <span className="text-chalk-2"> (you)</span> : null}
        </span>
        {presence === 'working' ? <span className="font-mono text-[11px] text-agent">working</span> : null}
        {member.admin ? <span className="text-[11px] text-chalk-2">admin</span> : null}
      </div>
      <MemberButtons member={member} actions={actions} />
      {actions.error ? <p role="alert" className="text-xs text-danger">{actions.error}</p> : null}
    </li>
  );
};

/** The member list with pending requests on top: a side panel on large screens, a sheet on phones. */
export const MembersList = ({ room, pending, me }: MembersPanelProps) => (
  <div className="space-y-5">
    {pending.length > 0 ? (
      <ul className="space-y-2">
        {pending.map((request) => <PendingRow key={request.requestId} request={request} />)}
      </ul>
    ) : null}
    <section className="space-y-2">
      <h3 className="text-xs font-semibold uppercase tracking-wider text-chalk-2">
        {memberCount(room.members.length)}
      </h3>
      <ul className="space-y-1">
        {room.members.map((member) => <MemberRow key={member.deviceId} room={room} member={member} me={me} />)}
      </ul>
    </section>
    <p className="text-xs leading-relaxed text-chalk-2">
      Messages are end to end encrypted with MLS. The relay only moves sealed messages and deletes them after 30 days.
    </p>
  </div>
);

export const MembersPanel = (props: MembersPanelProps) => (
  <aside
    aria-label="Members"
    className="scroll-thin w-72 shrink-0 overflow-y-auto border-l border-line p-4 max-lg:hidden"
  >
    <MembersList {...props} />
  </aside>
);
