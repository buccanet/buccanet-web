import { useState, type ReactNode } from 'react';

import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { BlockDialog } from '@/features/contacts/components/BlockDialog';
import { PhotoAvatar } from '@/features/profile/components/PhotoAvatar';
import { ReportDialog } from '@/features/report/components/ReportDialog';
import { VerifiedMark } from '@/features/safety/components/VerifiedMark';
import type { Activity, MemberInfo, PendingJoin, Presence, RoomInfo } from '@/sdk/types';
import { useBuccanet, useSession } from '@/sdk/useBuccanet';

import { decide } from '../actions';
import { useMemberActions } from '../hooks/useMemberActions';
import { showsAdmin } from '../utils/roomRoles';
import { roomDialogStrings as t } from '../constants/roomDialogStrings';
import { roomStrings } from '../constants/roomStrings';
import { PresenceDot } from './PresenceDot';

interface MembersPanelProps {
  room: RoomInfo;
  pending: PendingJoin[];
  me: string;
  /** Opens a member's profile, or the person's own for its own row. */
  onOpenMember?: (deviceId: string) => void;
}

const PendingRow = ({ request }: { request: PendingJoin }) => {
  const session = useSession();
  const [busy, setBusy] = useState(false);
  const act = async (approve: boolean) => {
    setBusy(true);
    await decide(session, request.roomId, request.requestId, approve).finally(() => setBusy(false));
  };
  return (
    <li className="space-y-2 rounded-control border border-warn/40 bg-warn/5 p-3">
      <div className="flex items-center gap-3">
        <Avatar name={request.name} kind={request.kind} size={28} />
        <span className="min-w-0 flex-1 truncate text-label">{t.asksToJoin(request.name)}</span>
      </div>
      <div className="flex gap-2">
        <Button size="small" className="flex-1" disabled={busy} onClick={() => void act(true)}>{t.letIn}</Button>
        <Button size="small" className="flex-1" variant="outline" disabled={busy} onClick={() => void act(false)}>
          {t.decline}
        </Button>
      </div>
    </li>
  );
};

type MemberActions = ReturnType<typeof useMemberActions>;

/** The dialogs a member's actions open: the block and removal confirmations and the report. */
type MemberDialog = 'block' | 'remove' | 'report' | null;

/** The dialog a member's action opened, if any. */
const MemberDialogs = ({ dialog, member, actions, onClose }: {
  dialog: MemberDialog; member: MemberInfo; actions: MemberActions; onClose: () => void;
}) => {
  if (dialog === 'block' && member.personId) {
    return <BlockDialog personId={member.personId} name={member.name} onClose={onClose} />;
  }
  if (dialog === 'report' && actions.reportTarget) {
    return <ReportDialog target={actions.reportTarget} onClose={onClose} />;
  }
  return dialog === 'remove' ? (
    <ConfirmDialog
      title={t.removeTitle(member.name)} confirmLabel={t.removeConfirm} variant="danger" onConfirm={actions.remove}
      onClose={onClose}
    >
      <p className="text-label text-muted">{t.removeBody}</p>
    </ConfirmDialog>
  ) : null;
};

/** What the person can do with a member, under its name. */
export const MemberButtons = ({ member, actions }: { member: MemberInfo; actions: MemberActions }) => {
  const [dialog, setDialog] = useState<MemberDialog>(null);
  const props = { variant: 'ghost', size: 'tiny', disabled: actions.busy } as const;
  const { canMessage, canAdd, canBlock, canUnblock, canManage, reportTarget } = actions;
  if (!canMessage && !canAdd && !canBlock && !canUnblock && !canManage && !reportTarget) {
    return null;
  }
  const close = () => setDialog(null);
  return (
    <div className="-ms-2 flex flex-wrap gap-1">
      {canMessage ? <Button {...props} onClick={() => void actions.message()}>{t.message}</Button> : null}
      {canAdd ? <Button {...props} onClick={() => void actions.add()}>{t.addContact}</Button> : null}
      {actions.canRemoveContact ? (
        <Button {...props} onClick={() => void actions.removeFromContacts()}>{t.removeContact}</Button>
      ) : null}
      {canManage ? (
        <Button {...props} onClick={() => void actions.toggleAdmin()}>
          {member.admin ? t.removeAdmin : t.makeAdmin}
        </Button>
      ) : null}
      {canManage ? (
        <Button {...props} className="hover:text-danger" onClick={() => setDialog('remove')}>{t.remove}</Button>
      ) : null}
      {reportTarget ? <Button {...props} onClick={() => setDialog('report')}>{t.report}</Button> : null}
      {canBlock ? (
        <Button {...props} className="hover:text-danger" onClick={() => setDialog('block')}>{t.block}</Button>
      ) : null}
      {canUnblock ? <Button {...props} onClick={() => void actions.unblock()}>{t.unblock}</Button> : null}
      <MemberDialogs dialog={dialog} member={member} actions={actions} onClose={close} />
    </div>
  );
};

/** The member's presence as the panel shows it: this device's own from the connection, others' from their signals. */
const presenceOf = (activity: Activity | undefined, member: MemberInfo, me: string, live: boolean): Presence => {
  if (member.deviceId === me) {
    return live ? 'online' : 'offline';
  }
  return activity?.presence ?? 'offline';
};

interface ProfileOpenerProps {
  member: MemberInfo;
  onOpenMember?: (deviceId: string) => void;
  /** The member's name, which reads as a link; the photo needs no underline. */
  name?: boolean;
  children: ReactNode;
}

/** The member's photo or name, which opens its profile where the list can open one. */
const ProfileOpener = ({ member, onOpenMember, name = false, children }: ProfileOpenerProps) => (onOpenMember ? (
  <button
    type="button" aria-label={t.profileOf(member.name)} onClick={() => onOpenMember(member.deviceId)}
    className={name ? 'text-start hover:underline' : 'rounded-full transition hover:brightness-110 active:scale-95'}
  >
    {children}
  </button>
) : children);

interface MemberRowProps {
  room: RoomInfo;
  member: MemberInfo;
  me: string;
  onOpenMember?: (deviceId: string) => void;
}

/** One member: its presence, name and role, the step an agent at work names, then what the person can do with it. */
const MemberRow = ({ room, member, me, onOpenMember }: MemberRowProps) => {
  const state = useBuccanet();
  const actions = useMemberActions(room, member, me);
  const activity = state.activity[room.roomId]?.[member.deviceId];
  const presence = presenceOf(activity, member, me, state.live);
  return (
    <li className="flex gap-3 py-2">
      <div className="flex h-7.5 shrink-0 items-center gap-3">
        <ProfileOpener member={member} onOpenMember={onOpenMember}>
          <PhotoAvatar name={member.name} kind={member.kind} photo={member.photo} size={30} />
        </ProfileOpener>
        <PresenceDot presence={presence} />
      </div>
      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex h-7.5 items-center gap-3">
          <span className={`min-w-0 flex-1 truncate text-label ${member.kind === 'agent' ? 'font-mono' : ''}`}>
            <ProfileOpener member={member} onOpenMember={onOpenMember} name>
              {member.name}
              {member.deviceId === me ? <span className="text-muted">{t.youSuffix}</span> : null}
            </ProfileOpener>
          </span>
          {presence === 'working' ? <span className="font-mono text-caption text-agent">{t.working}</span> : null}
          {actions.blocked ? <span className="text-caption text-danger">{t.blocked}</span> : null}
          {member.verified ? <VerifiedMark /> : null}
          {showsAdmin(room, member) ? <span className="text-caption text-muted">{t.admin}</span> : null}
        </div>
        {presence === 'working' && activity?.step ? (
          <p className="font-mono text-caption leading-snug text-agent">{activity.step}</p>
        ) : null}
        <MemberButtons member={member} actions={actions} />
        {actions.error ? <p role="alert" className="text-caption text-danger">{actions.error}</p> : null}
      </div>
    </li>
  );
};

/** The member list with pending requests on top: a side panel on large screens, a sheet on phones. */
export const MembersList = ({ room, pending, me, onOpenMember }: MembersPanelProps) => (
  <div className="space-y-5">
    {pending.length > 0 ? (
      <ul className="space-y-2">
        {pending.map((request) => <PendingRow key={request.requestId} request={request} />)}
      </ul>
    ) : null}
    <section className="space-y-2">
      <h2 className="text-caption font-semibold uppercase tracking-wider text-muted">
        {roomStrings.members(room.members.length)}
      </h2>
      <ul className="space-y-1">
        {room.members.map((member) => (
          <MemberRow key={member.deviceId} room={room} member={member} me={me} onOpenMember={onOpenMember} />
        ))}
      </ul>
    </section>
    <p className="text-caption leading-relaxed text-muted">
      {t.encryption}
    </p>
  </div>
);

export const MembersPanel = (props: MembersPanelProps) => (
  <aside
    aria-label={t.membersLabel}
    className="scroll-thin w-72 shrink-0 overflow-y-auto border-s border-line p-4 max-lg:hidden"
  >
    <MembersList {...props} />
  </aside>
);
