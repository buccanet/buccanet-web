import { useMemo, useState } from 'react';
import { Check } from 'lucide-react';

import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { Modal } from '@/components/ui/Modal';
import { SearchField } from '@/components/ui/SearchField';
import { common } from '@/i18n/common';
import { PhotoAvatar } from '@/features/profile/components/PhotoAvatar';
import type { RoomInfo } from '@/sdk/types';
import { useBuccanet } from '@/sdk/useBuccanet';

import { messageStrings } from '../../constants/messageStrings';
import { roomName, roomPeer } from '../../utils/roomName';

interface ForwardSheetProps {
  /** Sends the messages to the rooms chosen; the sheet stays open while it runs. */
  onSend: (roomIds: string[]) => Promise<void>;
  onClose: () => void;
}

const folded = (text: string): string => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

/** The rooms a message can go to: those the person writes in, apart from the devices room. */
const forwardable = (rooms: RoomInfo[], query: string): RoomInfo[] => {
  const wanted = folded(query.trim());
  return rooms.filter((room) => !room.devices && room.mayWrite !== false && folded(roomName(room)).includes(wanted));
};

const ROW = 'flex min-h-14 w-full items-center gap-3 rounded-small px-2 text-start transition hover:bg-raised '
  + 'active:bg-line';

const RoomChoice = ({ room, chosen, onToggle }: { room: RoomInfo; chosen: boolean; onToggle: () => void }) => {
  const peer = roomPeer(room);
  return (
    <li>
      <button type="button" role="checkbox" aria-checked={chosen} className={ROW} onClick={onToggle}>
        <PhotoAvatar name={roomName(room)} kind={peer?.kind ?? 'human'} photo={peer?.photo} size={36} />
        <span className="min-w-0 flex-1 truncate text-body">{roomName(room)}</span>
        <span
          aria-hidden className={`grid size-5 place-items-center rounded-small border-2 ${
            chosen ? 'border-accent bg-accent text-on-accent' : 'border-muted'}`}
        >
          {chosen ? <Icon icon={Check} size="0.75rem" /> : null}
        </span>
      </button>
    </li>
  );
};

/** The rooms to forward to, searchable, several at once. */
export const ForwardSheet = ({ onSend, onClose }: ForwardSheetProps) => {
  const { rooms } = useBuccanet();
  const [query, setQuery] = useState('');
  const [chosen, setChosen] = useState<ReadonlySet<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const shown = useMemo(() => forwardable(rooms, query), [rooms, query]);
  const toggle = (roomId: string) => setChosen((held) => {
    const next = new Set(held);
    return next.delete(roomId) ? next : next.add(roomId);
  });
  const send = () => {
    setBusy(true);
    void onSend([...chosen]).finally(() => setBusy(false));
  };
  return (
    <Modal title={messageStrings.forwardTitle} onClose={onClose}>
      <SearchField label={messageStrings.forwardSearch} value={query} onChange={setQuery} autoFocus />
      <ul className="scroll-thin max-h-80 space-y-1 overflow-y-auto">
        {shown.map((room) => (
          <RoomChoice
            key={room.roomId} room={room} chosen={chosen.has(room.roomId)} onToggle={() => toggle(room.roomId)}
          />
        ))}
        {shown.length === 0 ? <li className="p-2 text-label text-muted">{messageStrings.forwardNone}</li> : null}
      </ul>
      <div className="flex justify-end gap-2">
        <Button variant="ghost" onClick={onClose}>{common.cancel}</Button>
        <Button disabled={chosen.size === 0 || busy} onClick={send}>{messageStrings.forwardSend(chosen.size)}</Button>
      </div>
    </Modal>
  );
};
