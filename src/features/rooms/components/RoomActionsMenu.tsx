import {
  Archive, ArchiveRestore, Bell, Eye, EyeOff, ListPlus, Lock, LockOpen, Palette, Pin, PinOff, type LucideIcon,
} from 'lucide-react';

import { Icon } from '@/components/ui/Icon';
import { Popover } from '@/components/ui/Popover';
import { mediaStrings } from '@/features/media/constants/mediaStrings';
import type { RoomInfo } from '@/sdk/types';

import { roomListStrings as t } from '../constants/roomListStrings';
import type { RoomActions } from '../hooks/useRoomActions';
import { isUnread } from '../utils/roomFilter';

interface RoomActionsMenuProps {
  room: RoomInfo;
  actions: RoomActions;
  anchor: DOMRect;
  onClose: () => void;
}

interface Entry {
  label: string;
  icon: LucideIcon;
  run: () => void;
}

const entriesOf = (room: RoomInfo, actions: RoomActions): Entry[] => [
  room.pinnedAtMs
    ? { label: t.unpin, icon: PinOff, run: actions.togglePin }
    : { label: t.pin, icon: Pin, run: actions.togglePin },
  room.archived
    ? { label: t.unarchive, icon: ArchiveRestore, run: actions.toggleArchive }
    : { label: t.archive, icon: Archive, run: actions.toggleArchive },
  { label: t.notifications, icon: Bell, run: actions.openNotifications },
  isUnread(room)
    ? { label: t.markRead, icon: Eye, run: actions.toggleUnread }
    : { label: t.markUnread, icon: EyeOff, run: actions.toggleUnread },
  room.locked
    ? { label: t.unlock, icon: LockOpen, run: actions.toggleLock }
    : { label: t.lock, icon: Lock, run: actions.toggleLock },
  { label: t.addToList, icon: ListPlus, run: actions.openLists },
  { label: mediaStrings.wallpaper, icon: Palette, run: actions.openWallpaper },
];

const ITEM = 'flex min-h-10 w-full items-center gap-3 rounded-small px-3 text-start text-label text-fg hover:bg-raised '
  + 'focus:bg-raised focus:outline-none active:bg-line';

/** A room's actions beside its row, as the right click or the row's button opens them. */
export const RoomActionsMenu = ({ room, actions, anchor, onClose }: RoomActionsMenuProps) => (
  <Popover anchor={anchor} label={t.roomActions} onClose={onClose} role="menu">
    <div className="w-60 max-w-full">
      {entriesOf(room, actions).map((entry) => (
        <button
          key={entry.label} type="button" role="menuitem" className={ITEM}
          onClick={() => {
            onClose();
            entry.run();
          }}
        >
          <Icon icon={entry.icon} className="text-muted" />
          {entry.label}
        </button>
      ))}
    </div>
  </Popover>
);
