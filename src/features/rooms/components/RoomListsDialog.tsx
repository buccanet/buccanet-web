import { useState } from 'react';
import { CheckMark } from '@/components/ui/CheckMark';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { common } from '@/i18n/common';
import type { RoomInfo } from '@/sdk/types';
import { useBuccanet, useSession } from '@/sdk/useBuccanet';

import { setRoomLists } from '../api/organize';
import { roomListStrings as t } from '../constants/roomListStrings';

const ROW = 'flex min-h-11 w-full items-center gap-3 rounded-small px-2 text-start text-body transition '
  + 'hover:bg-raised';

/** The person's lists a room belongs to, each a box to tick. */
export const RoomListsDialog = ({ room, title, onClose }: { room: RoomInfo; title: string; onClose: () => void }) => {
  const session = useSession();
  const { lists } = useBuccanet();
  const [chosen, setChosen] = useState<ReadonlySet<string>>(new Set(room.lists));
  const toggle = (id: string) => setChosen((held) => {
    const next = new Set(held);
    return next.delete(id) ? next : next.add(id);
  });
  return (
    <ConfirmDialog
      title={t.listsOf(title)} confirmLabel={common.save} onClose={onClose}
      onConfirm={() => setRoomLists(session, room.roomId, [...chosen])}
    >
      {lists.length === 0 ? <p>{t.noLists}</p> : (
        <ul className="space-y-1">
          {lists.map((list) => (
            <li key={list.id}>
              <button
                type="button" role="checkbox" aria-checked={chosen.has(list.id)} className={ROW}
                onClick={() => toggle(list.id)}
              >
                <CheckMark on={chosen.has(list.id)} />
                <span className="min-w-0 flex-1 truncate text-fg">{list.name}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </ConfirmDialog>
  );
};
