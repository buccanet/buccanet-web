import { useEffect, useState } from 'react';
import { Bell, Palette, ScrollText } from 'lucide-react';

import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { Modal } from '@/components/ui/Modal';
import { Toggle } from '@/components/ui/Toggle';
import { starredMessages } from '@/features/chat/api/changes';
import { roomDialogStrings } from '@/features/chat/constants/roomDialogStrings';
import { messageGist } from '@/features/chat/utils/messageGist';
import { hasRoles, showsAdmin } from '@/features/chat/utils/roomRoles';
import { WallpaperDialog } from '@/features/media/components/WallpaperDialog';
import { PasscodeDialog } from '@/features/lock/components/PasscodeDialog';
import { PhotoAvatar } from '@/features/profile/components/PhotoAvatar';
import { VerifiedMark } from '@/features/safety/components/VerifiedMark';
import { common } from '@/i18n/common';
import type { ChatMessage, RoomInfo } from '@/sdk/types';
import { useBuccanet, useSession } from '@/sdk/useBuccanet';

import { roomInfoStrings as t } from '../constants/roomInfoStrings';
import { roomListStrings } from '../constants/roomListStrings';
import { useRoomActions, type RoomActions } from '../hooks/useRoomActions';
import { InviteLinks } from './InviteLinks';
import { LeaveRoom } from './LeaveRoom';
import { NotificationsDialog } from './NotificationsDialog';
import { RoomIdentity } from './RoomIdentity';
import { RoomSettings } from './RoomSettings';
import { SharedItemsView } from './SharedItemsView';

interface RoomInfoDialogProps {
  room: RoomInfo;
  onOpenMember: (deviceId: string) => void;
  onOpenRules: () => void;
  onJump: (messageId: string) => void;
  onClose: () => void;
}

/** The level a room notifies at, said as the default when it follows the default of its category. */
const levelText = (room: RoomInfo): string => {
  const level = roomListStrings.levels[room.notifications];
  return room.notificationsChosen ? level : roomListStrings.useDefault(level);
};

const ROW = 'flex min-h-11 w-full items-center gap-3 rounded-small px-2 text-start text-label hover:bg-raised';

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

interface StarredHereProps {
  roomId: string;
  onJump: (id: string) => void;
}

/** The person's starred messages of this room, each jumping to its place in the conversation. */
const StarredHere = ({ roomId, onJump }: StarredHereProps) => {
  const session = useSession();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const me = useBuccanet().me?.deviceId ?? '';
  useEffect(() => {
    void starredMessages(session).then((all) => setMessages(all.filter((message) => message.roomId === roomId)));
  }, [session, roomId]);
  return (
    <section className="space-y-1">
      <h3 className="text-label font-semibold">{t.starred}</h3>
      {messages.length === 0 ? <p className="text-label text-muted">{t.noStarred}</p> : messages.map((message) => (
        <button key={message.id} type="button" className={ROW} onClick={() => onJump(message.id)}>
          <span className="line-clamp-2">{messageGist(message, me)}</span>
        </button>
      ))}
    </section>
  );
};

interface PersonalSettingsProps {
  room: RoomInfo;
  actions: RoomActions;
  onOpenRules: () => void;
}

/** The person's own settings of the room: notification level, wallpaper, the rules and the lock. */
const PersonalSettings = ({ room, actions, onOpenRules }: PersonalSettingsProps) => (
  <section className="space-y-1">
    <button type="button" className={ROW} onClick={actions.openNotifications}>
      <Icon icon={Bell} className="text-muted" /><span className="flex-1">{t.notifications}</span>
      <span className="text-caption text-muted">{levelText(room)}</span>
    </button>
    <button type="button" className={ROW} onClick={actions.openWallpaper}>
      <Icon icon={Palette} className="text-muted" />{t.wallpaper}
    </button>
    <button type="button" className={ROW} onClick={onOpenRules}>
      <Icon icon={ScrollText} className="text-muted" />{t.rules}
    </button>
    <div className="px-2 pt-2">
      <Toggle label={t.lock} hint={t.lockHint} checked={room.locked} onChange={actions.toggleLock} />
    </div>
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
      <StarredHere roomId={room.roomId} onJump={jump} />
      <PersonalSettings room={room} actions={actions} onOpenRules={onOpenRules} />
      {room.admin && hasRoles(room) ? <RoomSettings room={room} /> : null}
      {room.admin && hasRoles(room) ? <InviteLinks roomId={room.roomId} /> : null}
      <div className="flex justify-between gap-2">
        <LeaveRoom room={room} />
        <Button variant="ghost" onClick={onClose}>{common.close}</Button>
      </div>
      {actions.dialog === 'notifications' ? <NotificationsDialog room={room} onClose={actions.close} /> : null}
      {actions.dialog === 'wallpaper' ? <WallpaperDialog roomId={room.roomId} onClose={actions.close} /> : null}
      {actions.dialog === 'passcode' ? <PasscodeDialog onSet={actions.lock} onClose={actions.close} /> : null}
    </Modal>
  );
};
