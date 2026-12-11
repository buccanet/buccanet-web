import { Link } from 'react-router';
import { ChevronLeft, Info, Link2, Search, Timer, UserPlus, Users } from 'lucide-react';

import { Icon } from '@/components/ui/Icon';
import { IconButton } from '@/components/ui/IconButton';
import type { RoomInfo } from '@/sdk/types';

import { roomInfoStrings } from '@/features/rooms/constants/roomInfoStrings';
import { searchStrings } from '@/features/search/constants/searchStrings';
import { formatSpan } from '@/i18n/dates';

import { roomStrings } from '../constants/roomStrings';
import { roomName } from '../utils/roomName';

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
export const RoomHeader = ({ room, waiting, onOpen, onSearch }: RoomHeaderProps) => (
  <header className="flex items-center gap-1 border-b border-line px-2 py-1 md:ps-4">
    <Link to="/" className={BACK} aria-label={roomStrings.back}>
      <Icon icon={ChevronLeft} className="rtl:-scale-x-100" />
    </Link>
    <div className="min-w-0 flex-1 px-1">
      <h1 className="flex items-center gap-1 truncate text-body font-semibold">
        {roomName(room)}
        {room.disappearingSecs > 0 ? (
          <span
            role="img"
            aria-label={roomInfoStrings.disappearingOn(formatSpan(room.disappearingSecs))}
            className="text-muted"
          >
            <Icon icon={Timer} size="0.875rem" />
          </span>
        ) : null}
      </h1>
      <p className="truncate text-caption text-muted">{room.members.map((member) => member.name).join(', ')}</p>
    </div>
    {onSearch ? <IconButton icon={Search} label={searchStrings.inRoom} onClick={onSearch} /> : null}
    <PeopleButton waiting={waiting} onOpen={onOpen} />
    <IconButton icon={Info} label={roomInfoStrings.open} onClick={() => onOpen('info')} />
    {room.peer ? null : <IconButton icon={UserPlus} label={roomStrings.addPeople} onClick={() => onOpen('add')} />}
    <IconButton icon={Link2} label={roomStrings.invite} onClick={() => onOpen('invite')} />
  </header>
);
