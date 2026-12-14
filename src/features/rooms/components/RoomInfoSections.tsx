import { useEffect, useState } from 'react';
import { Bell, Palette, ScrollText } from 'lucide-react';

import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { Toggle } from '@/components/ui/Toggle';
import { starredMessages } from '@/features/chat/api/changes';
import { messageGist } from '@/features/chat/utils/messageGist';
import { hasRoles } from '@/features/chat/utils/roomRoles';
import { PasscodeDialog } from '@/features/lock/components/PasscodeDialog';
import { WallpaperDialog } from '@/features/media/components/WallpaperDialog';
import { common } from '@/i18n/common';
import type { ChatMessage, RoomInfo } from '@/sdk/types';
import { useBuccanet, useSession } from '@/sdk/useBuccanet';

import { roomInfoStrings as t } from '../constants/roomInfoStrings';
import { roomListStrings } from '../constants/roomListStrings';
import type { RoomActions } from '../hooks/useRoomActions';
import { LeaveRoom } from './LeaveRoom';
import { NotificationsDialog } from './NotificationsDialog';

/** The sections a room's details and a contact's info share: starred messages, the person's settings, the foot. */

/** The level a room notifies at, said as the default when it follows the default of its category. */
const levelText = (room: RoomInfo): string => {
  const level = roomListStrings.levels[room.notifications];
  return room.notificationsChosen ? level : roomListStrings.useDefault(level);
};

export const ROW = 'flex min-h-11 w-full items-center gap-3 rounded-small px-2 text-start text-label hover:bg-raised';

interface StarredHereProps {
  room: RoomInfo;
  onJump: (id: string) => void;
}

/** The person's starred messages of this room, each jumping to its place in the conversation. */
export const StarredHere = ({ room, onJump }: StarredHereProps) => {
  const { roomId } = room;
  const noneText = hasRoles(room) ? t.noStarred : t.noStarredChat;
  const session = useSession();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const me = useBuccanet().me?.deviceId ?? '';
  useEffect(() => {
    void starredMessages(session).then((all) => setMessages(all.filter((message) => message.roomId === roomId)));
  }, [session, roomId]);
  return (
    <section className="space-y-1">
      <h3 className="text-label font-semibold">{hasRoles(room) ? t.starred : t.starredChat}</h3>
      {messages.length === 0 ? <p className="text-label text-muted">{noneText}</p> : messages.map((message) => (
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
  /** Opens the rules of a group; a direct chat has none. */
  onOpenRules?: () => void;
}

/** The person's own settings of the room: notification level, wallpaper, a group's rules and the lock. */
export const PersonalSettings = ({ room, actions, onOpenRules }: PersonalSettingsProps) => (
  <section className="space-y-1">
    <button type="button" className={ROW} onClick={actions.openNotifications}>
      <Icon icon={Bell} className="text-muted" /><span className="flex-1">{t.notifications}</span>
      <span className="text-caption text-muted">{levelText(room)}</span>
    </button>
    <button type="button" className={ROW} onClick={actions.openWallpaper}>
      <Icon icon={Palette} className="text-muted" />{t.wallpaper}
    </button>
    {onOpenRules ? (
      <button type="button" className={ROW} onClick={onOpenRules}>
        <Icon icon={ScrollText} className="text-muted" />{t.rules}
      </button>
    ) : null}
    <div className="px-2 pt-2">
      <Toggle
        label={hasRoles(room) ? t.lock : t.lockChat} hint={t.lockHint} checked={room.locked}
        onChange={actions.toggleLock}
      />
    </div>
  </section>
);


/** Leaving the room, or deleting a direct chat, and Close. */
export const InfoFoot = ({ room, onClose }: { room: RoomInfo; onClose: () => void }) => (
  <div className="flex justify-between gap-2">
    <LeaveRoom room={room} />
    <Button variant="ghost" onClick={onClose}>{common.close}</Button>
  </div>
);

/** The dialogs the person's settings open: the notification level, the wallpaper, the passcode before a lock. */
export const ActionDialogs = ({ room, actions }: { room: RoomInfo; actions: RoomActions }) => {
  if (actions.dialog === 'notifications') {
    return <NotificationsDialog room={room} onClose={actions.close} />;
  }
  if (actions.dialog === 'wallpaper') {
    return <WallpaperDialog roomId={room.roomId} onClose={actions.close} />;
  }
  return actions.dialog === 'passcode' ? <PasscodeDialog onSet={actions.lock} onClose={actions.close} /> : null;
};
