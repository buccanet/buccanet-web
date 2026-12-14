import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { ChevronLeft } from 'lucide-react';

import { Button } from '@/components/ui/Button';
import { IconButton } from '@/components/ui/IconButton';
import { useShortcut } from '@/components/ui/shortcuts';
import { Toggle } from '@/components/ui/Toggle';
import { roomStrings } from '@/features/chat/constants/roomStrings';
import { SHORTCUTS } from '@/features/chat/constants/shortcuts';
import { useToday } from '@/i18n/useToday';
import type { RoomInfo } from '@/sdk/types';
import { useSession } from '@/sdk/useBuccanet';

import { keepArchived, setKeepArchived } from '../api/organize';
import { roomListStrings as t } from '../constants/roomListStrings';
import { useListAnchor } from '../hooks/useListAnchor';
import { ALL, listedRooms, type RoomFilter } from '../utils/roomFilter';
import { ArchivedEntry } from './ArchivedEntry';
import { ListsDialog } from './ListsDialog';
import { RoomFilters } from './RoomFilters';
import { RoomRow } from './RoomRow';

interface RoomListProps {
  rooms: RoomInfo[];
  /** The list is out of sight, as on a phone while a room is open; it finds its place again when it comes back. */
  hidden: boolean;
  /** Starts a new room, offered under the words of an empty list. */
  onCreate: () => void;
}

/** The archive's header: the way back, and whether a new message leaves an archived room in the archive. */
const ArchiveHeader = ({ onBack }: { onBack: () => void }) => {
  const session = useSession();
  const [keep, setKeep] = useState<boolean | null>(null);
  useEffect(() => {
    void keepArchived(session).then(setKeep);
  }, [session]);
  const change = (next: boolean) => {
    setKeep(next);
    void setKeepArchived(session, next);
  };
  return (
    <div className="space-y-2 border-b border-line px-2 pb-3">
      <div className="flex items-center gap-1">
        <IconButton icon={ChevronLeft} label={t.back} onClick={onBack} className="rtl:-scale-x-100" />
        <h2 className="text-body font-semibold">{t.archivedTitle}</h2>
      </div>
      {keep === null ? null : (
        <div className="px-2">
          <Toggle label={t.keepArchived} hint={t.keepArchivedHint} checked={keep} onChange={change} />
        </div>
      )}
    </div>
  );
};

/**
 * Alt and the up or down arrow open the room above or below the open one in the list as it shows, or its first room.
 * In a field that holds text the arrows stay the field's.
 */
const useRoomSteps = (shown: RoomInfo[]) => {
  const { roomId } = useParams();
  const navigate = useNavigate();
  const step = (by: number) => {
    const at = shown.findIndex((room) => room.roomId === roomId);
    const next = at === -1 ? shown[0] : shown[at + by];
    if (next) {
      void navigate(`/chat/${next.roomId}`);
    }
  };
  useShortcut(SHORTCUTS.previousRoom, () => step(-1), 'emptyFields');
  useShortcut(SHORTCUTS.nextRoom, () => step(1), 'emptyFields');
};

const emptyText = (noRoom: boolean, archive: boolean): string => {
  if (noRoom) {
    return roomStrings.emptyList;
  }
  return archive ? t.archivedEmpty : t.filterEmpty;
};

/**
 * The person's rooms in the SDK's order, pinned first: the main list narrowed by a filter chip, with the archive's
 * entry at its top, or the archive itself. Switching reads nothing from the network.
 */
export const RoomList = ({ rooms, hidden, onCreate }: RoomListProps) => {
  const today = useToday();
  const anchor = useListAnchor<HTMLElement>(hidden, 'data-room-id');
  const [filter, setFilter] = useState<RoomFilter>(ALL);
  const [archive, setArchive] = useState(false);
  const [managing, setManaging] = useState(false);
  const shown = useMemo(() => listedRooms(rooms, archive, filter), [rooms, archive, filter]);
  const archivedCount = useMemo(() => listedRooms(rooms, true, ALL).length, [rooms]);
  useRoomSteps(shown);
  const empty = rooms.every((room) => room.devices);
  return (
    <div className="flex min-h-0 flex-1 flex-col pt-3">
      {archive ? <ArchiveHeader onBack={() => setArchive(false)} /> : (
        <RoomFilters filter={filter} onFilter={setFilter} onManageLists={() => setManaging(true)} />
      )}
      <nav
        ref={anchor.ref} onScroll={anchor.onScroll} aria-label={roomStrings.rooms}
        className="scroll-thin relative flex-1 overflow-y-auto"
      >
        {!archive && archivedCount > 0 ? (
          <ArchivedEntry count={archivedCount} onOpen={() => setArchive(true)} />
        ) : null}
        {shown.map((room) => <RoomRow key={room.roomId} room={room} today={today} />)}
        {shown.length === 0 ? (
          <div className="space-y-3 p-4">
            <p className="text-label text-muted">{emptyText(empty, archive)}</p>
            {empty && !archive ? <Button size="compact" onClick={onCreate}>{roomStrings.newRoom}</Button> : null}
          </div>
        ) : null}
      </nav>
      {managing ? <ListsDialog onClose={() => setManaging(false)} /> : null}
    </div>
  );
};
