import { useState } from 'react';

import { ChoiceList } from '@/components/ui/ChoiceList';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';

import { messageStrings } from '../../constants/messageStrings';

const DAY_MS = 24 * 60 * 60 * 1000;

type PinLength = 'day' | 'week' | 'month';

const LENGTHS: Record<PinLength, number> = { day: DAY_MS, week: 7 * DAY_MS, month: 30 * DAY_MS };

const CHOICES = [
  { value: 'day', label: messageStrings.pinDay },
  { value: 'week', label: messageStrings.pinWeek },
  { value: 'month', label: messageStrings.pinMonth },
] as const;

interface PinDialogProps {
  /** Pins the message for that long, in milliseconds. */
  onPin: (durationMs: number) => Promise<unknown>;
  onClose: () => void;
}

/** How long a message stays pinned for every member: 24 hours, 7 days or 30 days. */
export const PinDialog = ({ onPin, onClose }: PinDialogProps) => {
  const [length, setLength] = useState<PinLength>('week');
  return (
    <ConfirmDialog
      title={messageStrings.pinTitle} confirmLabel={messageStrings.pin} onConfirm={() => onPin(LENGTHS[length])}
      onClose={onClose}
    >
      <ChoiceList label={messageStrings.pinFor} choices={CHOICES} value={length} onChange={setLength} />
    </ConfirmDialog>
  );
};
