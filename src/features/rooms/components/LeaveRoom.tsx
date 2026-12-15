import { useState } from 'react';
import { useNavigate } from 'react-router';

import { Button } from '@/components/ui/Button';
import { ChoiceList } from '@/components/ui/ChoiceList';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { setAdmin } from '@/features/chat/actions';
import { hasRoles } from '@/features/chat/utils/roomRoles';
import type { MemberInfo, RoomInfo } from '@/sdk/types';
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

/** The other members when this device is the group's only admin among them: one of them must take the role first. */
const successorsOf = (room: RoomInfo): MemberInfo[] => {
  const others = room.members.filter((member) => !member.own);
  const otherAdmin = others.some((member) => member.admin);
  return hasRoles(room) && room.admin && !otherAdmin ? others : [];
};

/**
 * Leaving a room, or deleting a direct chat, behind a confirmation that says what goes. The group's last admin
 * first names who takes the role, as WhatsApp asks.
 */
export const LeaveRoom = ({ room }: { room: RoomInfo }) => {
  const words = wordsOf(room);
  const session = useSession();
  const navigate = useNavigate();
  const [asking, setAsking] = useState(false);
  const successors = successorsOf(room);
  const [successor, setSuccessor] = useState<string | null>(null);
  const leave = async () => {
    if (successors.length > 0) {
      await setAdmin(session, room.roomId, successor ?? '', true);
    }
    await leaveRoom(session, room.roomId);
    await navigate('/');
  };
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
