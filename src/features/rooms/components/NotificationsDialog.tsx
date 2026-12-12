import { useState } from 'react';

import { ChoiceList } from '@/components/ui/ChoiceList';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { common } from '@/i18n/common';
import { defaultFor, resetRoomNotifications } from '@/features/notifications/api/defaults';
import { useNotificationDefaults } from '@/features/notifications/hooks/useNotificationDefaults';
import type { NotificationLevel, RoomInfo } from '@/sdk/types';
import { useSession } from '@/sdk/useBuccanet';

import { setRoomNotifications } from '../api/organize';
import { roomListStrings as t } from '../constants/roomListStrings';

const LEVELS: NotificationLevel[] = ['every', 'tenMinutes', 'hourly', 'mentions', 'off'];

type Choice = NotificationLevel | 'default';

/**
 * How often a room notifies the person, on all of the person's devices: the default of direct chats or groups, named
 * with the level it gives, or a level of the room's own.
 */
export const NotificationsDialog = ({ room, onClose }: { room: RoomInfo; onClose: () => void }) => {
  const session = useSession();
  const { defaults } = useNotificationDefaults();
  const [choice, setChoice] = useState<Choice>(room.notificationsChosen ? room.notifications : 'default');
  const fallback = defaults ? t.levels[defaultFor(defaults, room)] : '';
  const choices = [
    { value: 'default' as const, label: t.useDefault(fallback) },
    ...LEVELS.map((level) => ({ value: level, label: t.levels[level] })),
  ];
  const save = () => (choice === 'default'
    ? resetRoomNotifications(session, room.roomId)
    : setRoomNotifications(session, room.roomId, choice));
  return (
    <ConfirmDialog title={t.levelsTitle} confirmLabel={common.save} onClose={onClose} onConfirm={save}>
      <ChoiceList label={t.levelsTitle} choices={choices} value={choice} onChange={setChoice} />
    </ConfirmDialog>
  );
};
