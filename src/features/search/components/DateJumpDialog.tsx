import { useState } from 'react';

import { Calendar } from '@/components/ui/Calendar';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { startOfDay } from '@/i18n/dates';
import { useSession } from '@/sdk/useBuccanet';

import { messageNear } from '../api/search';
import { searchStrings as t } from '../constants/searchStrings';

interface DateJumpDialogProps {
  roomId: string;
  jumpTo: (messageId: string) => void;
  onClose: () => void;
}

/** Picks a day, then shows the room's first message from it, or the nearest one the device holds. */
export const DateJumpDialog = ({ roomId, jumpTo, onClose }: DateJumpDialogProps) => {
  const session = useSession();
  const [day, setDay] = useState(() => startOfDay(new Date()));
  const go = async () => {
    const id = await messageNear(session, roomId, day.getTime());
    if (!id) {
      throw new Error(t.noMessageThen);
    }
    jumpTo(id);
  };
  return (
    <ConfirmDialog title={t.jumpToDate} confirmLabel={t.go} onConfirm={go} onClose={onClose}>
      <Calendar
        value={day} onChange={setDay} max={new Date()} labels={{ previous: t.previousMonth, next: t.nextMonth }}
      />
    </ConfirmDialog>
  );
};
