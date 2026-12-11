import { useState } from 'react';

import { ChoiceList } from '@/components/ui/ChoiceList';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { common } from '@/i18n/common';
import type { NotificationLevel, RoomInfo } from '@/sdk/types';
import { useSession } from '@/sdk/useBuccanet';

import { setRoomNotifications } from '../api/organize';
import { roomListStrings as t } from '../constants/roomListStrings';

const LEVELS: NotificationLevel[] = ['every', 'tenMinutes', 'hourly', 'mentions', 'off'];
const CHOICES = LEVELS.map((level) => ({ value: level, label: t.levels[level] }));

/** How often a room notifies the person, on all of the person's devices. */
export const NotificationsDialog = ({ room, onClose }: { room: RoomInfo; onClose: () => void }) => {
  const session = useSession();
  const [level, setLevel] = useState<NotificationLevel>(room.notifications);
  return (
    <ConfirmDialog
      title={t.levelsTitle} confirmLabel={common.save} onClose={onClose}
      onConfirm={() => setRoomNotifications(session, room.roomId, level)}
    >
      <ChoiceList label={t.levelsTitle} choices={CHOICES} value={level} onChange={setLevel} />
    </ConfirmDialog>
  );
};
