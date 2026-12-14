import { useState } from 'react';
import { useNavigate } from 'react-router';

import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { hasRoles } from '@/features/chat/utils/roomRoles';
import type { RoomInfo } from '@/sdk/types';
import { useSession } from '@/sdk/useBuccanet';

import { leaveRoom } from '../api/roomDetails';
import { roomInfoStrings as t } from '../constants/roomInfoStrings';

/**
 * The words of leaving, the same leave underneath: a group is left, or deleted when this device is its only member,
 * and a direct chat is deleted from this device.
 */
const wordsOf = (room: RoomInfo) => {
  if (!hasRoles(room)) {
    return { action: t.deleteChat, title: t.deleteChatTitle, body: t.deleteChatBody };
  }
  return { action: t.leave, title: t.leaveTitle, body: room.members.length === 1 ? t.leaveAloneBody : t.leaveBody };
};

/** Leaving a room, or deleting a direct chat, behind a confirmation that says what goes. */
export const LeaveRoom = ({ room }: { room: RoomInfo }) => {
  const words = wordsOf(room);
  const session = useSession();
  const navigate = useNavigate();
  const [asking, setAsking] = useState(false);
  const leave = async () => {
    await leaveRoom(session, room.roomId);
    await navigate('/');
  };
  return (
    <>
      <Button variant="danger" size="small" onClick={() => setAsking(true)}>{words.action}</Button>
      {asking ? (
        <ConfirmDialog
          title={words.title} confirmLabel={words.action} variant="danger" onConfirm={leave}
          onClose={() => setAsking(false)}
        >
          <p>{words.body}</p>
        </ConfirmDialog>
      ) : null}
    </>
  );
};
