import { NavLink } from 'react-router';

import { formatListTime } from '@/i18n/dates';
import { useToday } from '@/i18n/useToday';
import { PhotoAvatar } from '@/features/profile/components/PhotoAvatar';
import type { RoomInfo } from '@/sdk/types';

import { roomStrings } from '../constants/roomStrings';
import { useListAnchor } from '../hooks/useListAnchor';
import { roomName, roomPeer } from '../utils/roomName';
import { roomPreview } from '../utils/roomPreview';

interface RoomListProps {
  rooms: RoomInfo[];
  /** The list is out of sight, as on a phone while a room is open; it finds its place again when it comes back. */
  hidden: boolean;
}

/** A compact count whose width follows its digits without moving the room's name. */
const UnreadBadge = ({ count }: { count: number }) => (
  <span
    className={'grid h-5 min-w-5 shrink-0 place-items-center rounded-full bg-accent px-1 text-caption font-semibold '
      + 'text-on-accent'}
    aria-label={roomStrings.unread(count)}
  >
    {count}
  </span>
);

const ROW = 'flex items-center gap-3 px-4 py-3 transition hover:bg-raised active:bg-line';

/** The preview line: the draft first, then the newest message with who wrote it, else the member count. */
const Preview = ({ room }: { room: RoomInfo }) => {
  const preview = roomPreview(room);
  return (
    <span className="flex min-w-0 items-center gap-2 text-label text-muted">
      <span className="min-w-0 flex-1 truncate">
        {preview.draft ? <span className="font-medium text-accent-fg">{roomStrings.draftPrefix}</span> : null}
        {preview.text}
      </span>
      {room.unread > 0 ? <UnreadBadge count={room.unread} /> : null}
    </span>
  );
};

/** One room: a direct chat shows the other person's photo, any other room its initials. */
const RoomRow = ({ room, today }: { room: RoomInfo; today: Date }) => {
  const agents = room.members.filter((member) => member.kind === 'agent').length;
  const peer = roomPeer(room);
  const at = room.lastActivityMs > 0 ? new Date(room.lastActivityMs) : null;
  return (
    <NavLink
      to={`/chat/${room.roomId}`} data-room-id={room.roomId}
      className={({ isActive }) => `${ROW} ${isActive ? 'bg-raised' : ''}`}
    >
      <PhotoAvatar name={roomName(room)} kind={peer?.kind ?? 'human'} photo={peer?.photo} size={44} />
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline gap-2">
          <span className="min-w-0 flex-1 truncate text-body font-medium">{roomName(room)}</span>
          {agents > 0 ? (
            <span className="shrink-0 font-mono text-caption text-agent" title={roomStrings.agentsLabel(agents)}>
              {roomStrings.agents(agents)}
            </span>
          ) : null}
          {at ? (
            <time
              dateTime={at.toISOString()}
              className={`shrink-0 text-caption ${room.unread > 0 ? 'text-accent-fg' : 'text-muted'}`}
            >
              {formatListTime(at, today)}
            </time>
          ) : null}
        </span>
        <Preview room={room} />
      </span>
    </NavLink>
  );
};

/** The person's rooms, most recently active first, in the order the SDK gives. */
export const RoomList = ({ rooms: all, hidden }: RoomListProps) => {
  const today = useToday();
  const anchor = useListAnchor<HTMLElement>(hidden, 'data-room-id');
  // The Devices dialog shows the person's devices room, so the list leaves it out.
  const rooms = all.filter((room) => !room.devices);
  if (rooms.length === 0) {
    return <p className="p-4 text-label text-muted">{roomStrings.emptyList}</p>;
  }
  return (
    <nav
      ref={anchor.ref} onScroll={anchor.onScroll} aria-label={roomStrings.rooms}
      className="scroll-thin relative flex-1 overflow-y-auto"
    >
      {rooms.map((room) => <RoomRow key={room.roomId} room={room} today={today} />)}
    </nav>
  );
};
