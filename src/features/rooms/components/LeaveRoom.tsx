import { useState } from 'react';
import { useNavigate } from 'react-router';

import { Button } from '@/components/ui/Button';
import { ChoiceList } from '@/components/ui/ChoiceList';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { hasRoles } from '@/features/chat/utils/roomRoles';
import { errorCode } from '@/sdk/errors';
import type { MemberInfo, RoomInfo } from '@/sdk/types';
import { useSession } from '@/sdk/useBuccanet';

import { leaveRoom, leaveRoomHandingOver } from '../api/roomDetails';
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

/** The other members when this device is the group's only admin among them: one of them must take the role first. */
const successorsOf = (room: RoomInfo): MemberInfo[] => {
  const others = room.members.filter((member) => !member.own);
  const otherAdmin = others.some((member) => member.admin);
  return hasRoles(room) && room.admin && !otherAdmin ? others : [];
};

/** The code of a successor whose person's card this device does not hold yet. */
const SUCCESSOR_NOT_READY = 'successor_not_ready';

/**
 * The leave of a room and the successor its last admin names. A successor who cannot take the role yet is unpicked,
 * and the dialog says why so the person picks again.
 */
const useLeave = (room: RoomInfo) => {
  const session = useSession();
  const navigate = useNavigate();
  const successors = successorsOf(room);
  const [successor, setSuccessor] = useState<string | null>(null);
  const handOver = (deviceId: string) =>
    leaveRoomHandingOver(session, room.roomId, deviceId).catch((cause: unknown) => {
      const name = successors.find((member) => member.deviceId === deviceId)?.name;
      if (errorCode(cause) !== SUCCESSOR_NOT_READY || !name) {
        throw cause;
      }
      setSuccessor(null);
      throw new Error(t.successorNotReady(name));
    });
  const leave = async () => {
    await (successor && successors.length > 0 ? handOver(successor) : leaveRoom(session, room.roomId));
    await navigate('/');
  };
  return { successors, successor, setSuccessor, leave };
};

/**
 * Leaving a room, or deleting a direct chat, behind a confirmation that says what goes. The group's last admin
 * first names who takes the role, as WhatsApp asks.
 */
export const LeaveRoom = ({ room }: { room: RoomInfo }) => {
  const words = wordsOf(room);
  const [asking, setAsking] = useState(false);
  const { successors, successor, setSuccessor, leave } = useLeave(room);
  return (
    <>
      <Button variant="danger" size="small" onClick={() => setAsking(true)}>{words.action}</Button>
      {asking ? (
        <ConfirmDialog
          title={words.title} confirmLabel={words.action} variant="danger" onConfirm={leave}
          disabled={successors.length > 0 && successor === null}
          onClose={() => setAsking(false)}
        >
          <p>{words.body}</p>
          {successors.length > 0 ? (
            <ChoiceList
              label={t.chooseAdmin} value={successor} onChange={setSuccessor}
              choices={successors.map((member) => ({ value: member.deviceId, label: member.name }))}
            />
          ) : null}
        </ConfirmDialog>
      ) : null}
    </>
  );
};
