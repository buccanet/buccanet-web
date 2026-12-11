import { useState } from 'react';
import { useNavigate } from 'react-router';

import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import type { RoomInfo } from '@/sdk/types';
import { useSession } from '@/sdk/useBuccanet';

import { leaveRoom } from '../api/roomDetails';
import { roomInfoStrings as t } from '../constants/roomInfoStrings';

/** Leaving a room, behind a confirmation that says what goes. */
export const LeaveRoom = ({ room }: { room: RoomInfo }) => {
  const session = useSession();
  const navigate = useNavigate();
  const [asking, setAsking] = useState(false);
  const leave = async () => {
    await leaveRoom(session, room.roomId);
    await navigate('/');
  };
  return (
    <>
      <Button variant="danger" size="small" onClick={() => setAsking(true)}>{t.leave}</Button>
      {asking ? (
        <ConfirmDialog
          title={t.leaveTitle} confirmLabel={t.leave} variant="danger" onConfirm={leave}
          onClose={() => setAsking(false)}
        >
          <p>{t.leaveBody}</p>
        </ConfirmDialog>
      ) : null}
    </>
  );
};
