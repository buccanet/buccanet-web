import { Modal } from '@/components/ui/Modal';
import { PhotoAvatar } from '@/features/profile/components/PhotoAvatar';
import { SafetyNumber } from '@/features/safety/components/SafetyNumber';
import { VerifiedMark } from '@/features/safety/components/VerifiedMark';
import type { MemberInfo, RoomInfo } from '@/sdk/types';

import { roomDialogStrings as t } from '../constants/roomDialogStrings';
import { useMemberActions } from '../hooks/useMemberActions';
import { showsAdmin } from '../utils/roomRoles';
import { MemberButtons } from './MembersPanel';

interface MemberSheetProps {
  room: RoomInfo;
  member: MemberInfo;
  me: string;
  onClose: () => void;
}

/** One member of a room, opened from a mention or the member list: who it is, and what the person can do with it. */
export const MemberSheet = ({ room, member, me, onClose }: MemberSheetProps) => {
  const actions = useMemberActions(room, member, me);
  return (
    <Modal title={member.name} onClose={onClose}>
      <div className="flex items-center gap-4">
        <PhotoAvatar name={member.name} kind={member.kind} photo={member.photo} size={56} />
        <div className="min-w-0 space-y-1">
          <p className={`truncate text-body font-semibold ${member.kind === 'agent' ? 'font-mono' : ''}`}>
            {member.name}
            {member.deviceId === me ? <span className="font-normal text-muted">{t.youSuffix}</span> : null}
          </p>
          <p className="flex gap-2 text-caption text-muted">
            {showsAdmin(room, member) ? <span>{t.admin}</span> : null}
            {member.verified ? <VerifiedMark /> : null}
          </p>
        </div>
      </div>
      <MemberButtons member={member} actions={actions} />
      {member.own ? null : <SafetyNumber member={member} />}
      {actions.error ? <p role="alert" className="text-caption text-danger">{actions.error}</p> : null}
    </Modal>
  );
};
