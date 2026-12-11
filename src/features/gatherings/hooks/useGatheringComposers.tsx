import { useState, type ReactNode } from 'react';
import { CalendarPlus, ChartBar } from 'lucide-react';

import type { ChatMessage } from '@/sdk/types';
import { useSession } from '@/sdk/useBuccanet';

import { queueEvent, queuePoll } from '../api/gatherings';
import { EventComposer } from '../components/EventComposer';
import { PollComposer } from '../components/PollComposer';
import { gatheringStrings as t } from '../constants/gatheringStrings';

/** The poll and event entries of the paperclip, and the composer one of them opened. */
export const useGatheringComposers = (roomId: string, onQueued: (message: ChatMessage) => void) => {
  const session = useSession();
  const [open, setOpen] = useState<'poll' | 'event' | null>(null);
  const close = () => setOpen(null);
  const dialogs: Record<'poll' | 'event', ReactNode> = {
    poll: <PollComposer onClose={close} onAsk={(poll) => queuePoll(session, roomId, poll).then(onQueued)} />,
    event: <EventComposer onClose={close} onSave={(event) => queueEvent(session, roomId, event).then(onQueued)} />,
  };
  return {
    extras: [
      { label: t.poll, icon: ChartBar, run: () => setOpen('poll') },
      { label: t.event, icon: CalendarPlus, run: () => setOpen('event') },
    ],
    dialog: open ? dialogs[open] : null,
  };
};
