import { useNavigate } from 'react-router';

import { Button } from '@/components/ui/Button';
import { useControlState } from '@/components/ui/useControlState';
import { openDirect } from '@/features/contacts/actions';
import type { RoomInfo } from '@/sdk/types';
import { useSession } from '@/sdk/useBuccanet';

import { roomStrings } from '../constants/roomStrings';
import { roomName } from '../utils/roomName';

const NOTE = 'flex flex-wrap items-center justify-center gap-3 border-t border-line px-4 pt-4 '
  + 'pb-[max(1rem,env(safe-area-inset-bottom))] text-center text-label text-muted';

/**
 * In place of the composer once the other person deleted the direct chat: that messages here no longer reach them,
 * and New chat, which starts a fresh chat with them and opens it.
 */
export const PeerLeft = ({ room }: { room: RoomInfo }) => {
  const session = useSession();
  const navigate = useNavigate();
  const { state, run } = useControlState();
  const start = () => void run(async () => {
    const direct = await openDirect(session, room.peer ?? '');
    await navigate(`/chat/${direct.roomId}`);
  });
  return (
    <div role="status" className={NOTE}>
      <p className="min-w-0">{roomStrings.peerLeft(roomName(room))}</p>
      <Button size="small" state={state} onClick={start}>{roomStrings.newChat}</Button>
    </div>
  );
};
