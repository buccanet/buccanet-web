import { useContactShare } from '@/features/contacts/hooks/useContactShare';
import { useGatheringComposers } from '@/features/gatherings/hooks/useGatheringComposers';
import type { ChatMessage } from '@/sdk/types';

/** What the paperclip offers besides files: polls, events and contact cards, with the dialog one of them opened. */
export const useComposerExtras = (roomId: string, onQueued: (message: ChatMessage) => void) => {
  const gatherings = useGatheringComposers(roomId, onQueued);
  const contactShare = useContactShare(roomId, onQueued);
  return {
    extras: [...gatherings.extras, contactShare.extra],
    dialogs: (
      <>
        {gatherings.dialog}
        {contactShare.dialog}
      </>
    ),
  };
};
