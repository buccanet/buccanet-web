import { Modal } from '@/components/ui/Modal';
import { roomDialogStrings } from '@/features/chat/constants/roomDialogStrings';
import { hasRoles, showsAdmin } from '@/features/chat/utils/roomRoles';
import { PhotoAvatar } from '@/features/profile/components/PhotoAvatar';
import { VerifiedMark } from '@/features/safety/components/VerifiedMark';
import type { RoomInfo } from '@/sdk/types';

import { roomInfoStrings as t } from '../constants/roomInfoStrings';
import { useRoomActions } from '../hooks/useRoomActions';
import { InviteLinks } from './InviteLinks';
import { RoomIdentity } from './RoomIdentity';
import { ActionDialogs, InfoFoot, PersonalSettings, ROW, StarredHere } from './RoomInfoSections';
import { RoomSettings } from './RoomSettings';
import { SharedItemsView } from './SharedItemsView';

interface RoomInfoDialogProps {
  room: RoomInfo;
  onOpenMember: (deviceId: string) => void;
  onOpenRules: () => void;
  onJump: (messageId: string) => void;
  onClose: () => void;
}

/** The room's members, each opening its sheet, with their verified and admin marks. */
const Members = ({ room, onOpenMember }: Pick<RoomInfoDialogProps, 'room' | 'onOpenMember'>) => (
  <section className="space-y-1">
    <h3 className="text-label font-semibold">{t.members(room.members.length)}</h3>
    <ul>
      {room.members.map((member) => (
        <li key={member.deviceId}>
          <button type="button" className={ROW} onClick={() => onOpenMember(member.deviceId)}>
            <PhotoAvatar name={member.name} kind={member.kind} photo={member.photo} size={32} />
            <span className="min-w-0 flex-1 truncate">{member.name}</span>
            {member.verified ? <VerifiedMark /> : null}
            {showsAdmin(room, member) ? (
              <span className="text-caption text-muted">{roomDialogStrings.admin}</span>
            ) : null}
          </button>
        </li>
      ))}
    </ul>
  </section>
);

/**
 * A room's details: its photo, name and description, members, what it shared, its starred messages, the person's
 * notification level, lock and wallpaper, and for admins the room's settings.
 */
export const RoomInfoDialog = ({ room, onOpenMember, onOpenRules, onJump, onClose }: RoomInfoDialogProps) => {
  const actions = useRoomActions(room);
  const jump = (id: string) => {
    onClose();
    onJump(id);
  };
  return (
    <Modal title={t.title} onClose={onClose}>
      <RoomIdentity room={room} />
      <Members room={room} onOpenMember={onOpenMember} />
      <SharedItemsView roomId={room.roomId} />
      <StarredHere room={room} onJump={jump} />
      <PersonalSettings room={room} actions={actions} onOpenRules={onOpenRules} />
      {room.admin && hasRoles(room) ? <RoomSettings room={room} /> : null}
      {room.admin && hasRoles(room) ? <InviteLinks roomId={room.roomId} /> : null}
      <InfoFoot room={room} onClose={onClose} />
      <ActionDialogs room={room} actions={actions} />
    </Modal>
  );
};
