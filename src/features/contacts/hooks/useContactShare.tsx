import { useState } from 'react';
import { Contact } from 'lucide-react';

import type { AttachExtra } from '@/features/media/components/AttachMenu';
import type { ChatMessage } from '@/sdk/types';

import { ShareContactDialog } from '../components/ShareContactDialog';
import { contactsStrings as s } from '../constants/strings';

/** The paperclip's Contact entry, and the picker it opens. */
export const useContactShare = (roomId: string, onQueued: (message: ChatMessage) => void) => {
  const [open, setOpen] = useState(false);
  const extra: AttachExtra = { label: s.shareContact, icon: Contact, run: () => setOpen(true) };
  return {
    extra,
    dialog: open ? <ShareContactDialog roomId={roomId} onQueued={onQueued} onClose={() => setOpen(false)} /> : null,
  };
};
