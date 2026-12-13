import { useRef, useState } from 'react';
import { NavLink } from 'react-router';
import { AtSign, BellOff, Ellipsis, Lock, Pin } from 'lucide-react';

import { Icon } from '@/components/ui/Icon';
import { IconButton } from '@/components/ui/IconButton';
import { messageStrings } from '@/features/chat/constants/messageStrings';
import { roomStrings } from '@/features/chat/constants/roomStrings';
import { roomName } from '@/features/chat/utils/roomName';
import { PasscodeDialog } from '@/features/lock/components/PasscodeDialog';
import { WallpaperDialog } from '@/features/media/components/WallpaperDialog';
import { formatListTime } from '@/i18n/dates';
import type { RoomInfo } from '@/sdk/types';
import { useBuccanet } from '@/sdk/useBuccanet';

import { roomListStrings as t } from '../constants/roomListStrings';
import { useRoomActions } from '../hooks/useRoomActions';
import { roomPreview } from '../utils/roomPreview';
import { NotificationsDialog } from './NotificationsDialog';
import { RoomActionsMenu } from './RoomActionsMenu';
import { RoomAvatar } from './RoomAvatar';
import { RoomListsDialog } from './RoomListsDialog';

/** A compact count whose width follows its digits; a room marked unread shows a dot. */
const UnreadBadge = ({ room }: { room: RoomInfo }) => (
  <span
    className={'grid h-5 min-w-5 shrink-0 place-items-center rounded-full bg-accent px-1 text-caption font-semibold '
      + 'text-on-accent'}
    aria-label={room.unread > 0 ? roomStrings.unread(room.unread) : t.markUnread}
  >
    {room.unread > 0 ? room.unread : ''}
  </span>
);

/** An unread mention of the person waits in the room. */
const MentionBadge = ({ count }: { count: number }) => (
  <span
    role="img" aria-label={messageStrings.mentionBadge(count)}
    className="grid size-5 shrink-0 place-items-center rounded-full bg-accent text-caption font-bold text-on-accent"
  >
    @
  </span>
);

/** The marks of how the person set the room: muted or mentions only, locked, pinned. */
const RoomMarks = ({ room }: { room: RoomInfo }) => (
  <span className="flex shrink-0 items-center gap-1 text-muted">
    {room.notifications === 'off' ? (
      <span role="img" aria-label={t.muted}><Icon icon={BellOff} size="0.875rem" /></span>
    ) : null}
    {room.notifications === 'mentions' ? (
      <span role="img" aria-label={t.mentionsOnly}><Icon icon={AtSign} size="0.875rem" /></span>
    ) : null}
    {room.locked ? <span role="img" aria-label={t.locked}><Icon icon={Lock} size="0.875rem" /></span> : null}
    {room.pinnedAtMs ? <span role="img" aria-label={t.pinned}><Icon icon={Pin} size="0.875rem" /></span> : null}
  </span>
);

/** The preview line: the draft first, then the newest message with who wrote it, else the member count. */
const Preview = ({ room }: { room: RoomInfo }) => {
  const preview = roomPreview(room, useBuccanet().me?.deviceId ?? '');
  return (
    <span className="flex min-w-0 items-center gap-2 text-label text-muted">
      <span className="min-w-0 flex-1 truncate">
        {preview.draft ? <span className="font-medium text-accent-fg">{roomStrings.draftPrefix}</span> : null}
        {preview.text}
      </span>
      <RoomMarks room={room} />
      {room.unreadMentions > 0 ? <MentionBadge count={room.unreadMentions} /> : null}
      {room.unread > 0 || room.markedUnread ? <UnreadBadge room={room} /> : null}
    </span>
  );
};

const ROW = 'flex items-center gap-3 px-4 py-3 transition hover:bg-raised active:bg-line';
const MORE = 'absolute end-1 top-1/2 -translate-y-1/2 bg-raised opacity-0 group-hover:opacity-100 '
  + 'focus-visible:opacity-100 pointer-coarse:hidden';

const timeClass = (unread: boolean): string => `shrink-0 text-caption ${unread ? 'text-accent-fg' : 'text-muted'}`;

const RowLink = ({ room, today }: { room: RoomInfo; today: Date }) => {
  const agents = room.members.filter((member) => member.kind === 'agent').length;
  const at = room.lastActivityMs > 0 ? new Date(room.lastActivityMs) : null;
  const unread = room.unread > 0 || room.markedUnread;
  return (
    <NavLink to={`/chat/${room.roomId}`} className={({ isActive }) => `${ROW} ${isActive ? 'bg-raised' : ''}`}>
      <RoomAvatar room={room} />
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline gap-2">
          <span className="min-w-0 flex-1 truncate text-body font-medium">{roomName(room)}</span>
          {agents > 0 ? (
            <span className="shrink-0 font-mono text-caption text-agent" title={roomStrings.agentsLabel(agents)}>
              {roomStrings.agents(agents)}
            </span>
          ) : null}
          {at ? (
            <time dateTime={at.toISOString()} className={timeClass(unread)}>
              {formatListTime(at, today)}
            </time>
          ) : null}
        </span>
        <Preview room={room} />
      </span>
    </NavLink>
  );
};

/** The dialogs a room's actions open. */
const RoomDialogs = ({ room, actions }: { room: RoomInfo; actions: ReturnType<typeof useRoomActions> }) => {
  switch (actions.dialog) {
    case 'notifications':
      return <NotificationsDialog room={room} onClose={actions.close} />;
    case 'lists':
      return <RoomListsDialog room={room} title={roomName(room)} onClose={actions.close} />;
    case 'passcode':
      return <PasscodeDialog onSet={actions.lock} onClose={actions.close} />;
    case 'wallpaper':
      return <WallpaperDialog roomId={room.roomId} onClose={actions.close} />;
    default:
      return null;
  }
};

/**
 * One room: a direct chat shows the other person's photo, any other room its photo or initials. A right click or
 * the button at its end, shown on hover, opens the room's actions.
 */
export const RoomRow = ({ room, today }: { room: RoomInfo; today: Date }) => {
  const actions = useRoomActions(room);
  const row = useRef<HTMLDivElement>(null);
  const [anchor, setAnchor] = useState<DOMRect | null>(null);
  const open = () => setAnchor(row.current?.getBoundingClientRect() ?? null);
  return (
    <div
      ref={row} data-room-id={room.roomId} className="group relative"
      onContextMenu={(event) => {
        event.preventDefault();
        open();
      }}
    >
      <RowLink room={room} today={today} />
      <IconButton
        icon={Ellipsis} label={t.roomActions} aria-haspopup="menu" onClick={open} active={anchor !== null}
        className={MORE}
      />
      {anchor ? (
        <RoomActionsMenu room={room} actions={actions} anchor={anchor} onClose={() => setAnchor(null)} />
      ) : null}
      <RoomDialogs room={room} actions={actions} />
    </div>
  );
};
