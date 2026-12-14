import { Link } from 'react-router';
import { ChevronLeft, Link2, Search, Timer, UserPlus, Users } from 'lucide-react';

import { Icon } from '@/components/ui/Icon';
import { IconButton } from '@/components/ui/IconButton';
import { Menu } from '@/components/ui/Menu';
import { RoomAvatar } from '@/features/rooms/components/RoomAvatar';
import { roomInfoStrings } from '@/features/rooms/constants/roomInfoStrings';
import { searchStrings } from '@/features/search/constants/searchStrings';
import { formatSpan } from '@/i18n/dates';
import type { RoomInfo } from '@/sdk/types';
import { useBuccanet } from '@/sdk/useBuccanet';

import { roomStrings } from '../constants/roomStrings';
import { SHORTCUTS } from '../constants/shortcuts';
import { headerStatus } from '../utils/headerStatus';
import { roomName } from '../utils/roomName';
import { hasRoles } from '../utils/roomRoles';

export type RoomDialog = 'people' | 'rules' | 'invite' | 'add' | 'info';

interface RoomHeaderProps {
  room: RoomInfo;
  waiting: number;
  onOpen: (dialog: RoomDialog) => void;
  /** Opens the search of this room; absent where the room's messages are not shown. */
  onSearch?: () => void;
}

const BACK = 'grid size-11 shrink-0 place-items-center rounded-full text-muted transition hover:bg-raised '
  + 'hover:text-fg active:bg-line md:hidden';

/** The people button, with a dot while join requests wait for the person. */
const PeopleButton = ({ waiting, onOpen }: Pick<RoomHeaderProps, 'waiting' | 'onOpen'>) => (
  <span className="relative lg:hidden">
    <IconButton
      icon={Users} label={waiting > 0 ? roomStrings.peopleWaiting(waiting) : roomStrings.people}
      onClick={() => onOpen('people')}
    />
    {waiting > 0 ? <span aria-hidden className="absolute end-2 top-2 size-2 rounded-full bg-warn" /> : null}
  </span>
);

/**
 * The room's name and members, and the icons that open its dialogs. A direct chat stays between its two persons,
 * so it offers no Add people.
 */
/** What the title button opens: a group's info, or the other person's in a direct chat. */
const infoLabelOf = (room: RoomInfo): string =>
  (hasRoles(room) ? roomInfoStrings.openOf : roomInfoStrings.contactOpenOf)(roomName(room));

const LIVE = 'italic text-accent-fg';
const TITLE = 'flex min-w-0 flex-1 items-center gap-3 rounded-control px-1 py-1 text-start transition '
  + 'hover:bg-raised active:bg-line';

/**
 * What only a group offers: adding people, and the invite link. On a phone they fold into one menu, so the room's
 * name keeps the width it needs.
 */
const GroupButtons = ({ onOpen }: Pick<RoomHeaderProps, 'onOpen'>) => (
  <>
    <IconButton
      icon={UserPlus} label={roomStrings.addPeople} className="max-md:hidden" onClick={() => onOpen('add')}
    />
    <IconButton icon={Link2} label={roomStrings.invite} className="max-md:hidden" onClick={() => onOpen('invite')} />
    <Menu
      label={roomStrings.moreActions} className="md:hidden"
      items={[
        { label: roomStrings.addPeople, icon: UserPlus, onSelect: () => onOpen('add') },
        { label: roomStrings.invite, icon: Link2, onSelect: () => onOpen('invite') },
      ]}
    />
  </>
);

/**
 * The room's face, name and status as one target that opens its details. The status line keeps its height, so a
 * typing or recording note that comes and goes never moves the header.
 */
const TitleButton = ({ room, onOpen }: { room: RoomInfo; onOpen: () => void }) => {
  const { activity, me } = useBuccanet();
  const status = headerStatus(room, activity[room.roomId] ?? {}, me?.deviceId ?? '');
  return (
    <button type="button" className={TITLE} onClick={onOpen} aria-label={infoLabelOf(room)}>
      <RoomAvatar room={room} size={40} />
      <span className="min-w-0 flex-1">
        <span className="flex h-6 items-center gap-1 text-body font-semibold">
          <span role="heading" aria-level={1} className="truncate">{roomName(room)}</span>
          {room.disappearingSecs > 0 ? (
            <span
              role="img" aria-label={roomInfoStrings.disappearingOn(formatSpan(room.disappearingSecs))}
              className="text-muted"
            >
              <Icon icon={Timer} size="0.875rem" />
            </span>
          ) : null}
        </span>
        <span aria-live="polite" className={`block h-5 truncate text-caption ${status.live ? LIVE : 'text-muted'}`}>
          {status.text}
        </span>
      </span>
    </button>
  );
};

export const RoomHeader = ({ room, waiting, onOpen, onSearch }: RoomHeaderProps) => (
  <header className="flex items-center gap-1 border-b border-line px-2 py-1 md:ps-4">
    <Link to="/" className={BACK} aria-label={roomStrings.back}>
      <Icon icon={ChevronLeft} className="rtl:-scale-x-100" />
    </Link>
    <TitleButton room={room} onOpen={() => onOpen('info')} />
    {onSearch ? (
      <IconButton
        icon={Search} label={hasRoles(room) ? searchStrings.inRoom : searchStrings.inChat} onClick={onSearch}
        shortcut={SHORTCUTS.roomSearch}
      />
    ) : null}
    {hasRoles(room) ? <PeopleButton waiting={waiting} onOpen={onOpen} /> : null}
    {hasRoles(room) ? <GroupButtons onOpen={onOpen} /> : null}
  </header>
);
